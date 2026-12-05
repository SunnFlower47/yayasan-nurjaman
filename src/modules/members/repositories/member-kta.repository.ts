import { db } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import type { Prisma, PrismaClient } from "@prisma/client";
import { parseIsoDateOnly } from "../lib/member-helpers";
import type { MemberAssetTarget } from "../schemas/kta-schemas";
import {
  OptimisticMemberConcurrencyError,
  allocateGaplessKtaNo,
  rethrowMemberWriteError,
} from "./member-sequence";

export interface UpdateKtaMetadataParams {
  memberId: string;
  version: number;
  ktaStatus: "NOT_ISSUED" | "ISSUED";
  ktaNo: string | null;
  ktaIssuedOn: string | null;
}

function resolveEffectiveIssuedOn(
  ktaStatus: "NOT_ISSUED" | "ISSUED",
  ktaIssuedOn: string | null,
  fallbackIssuedOn: Date | null
): Date | null {
  if (ktaIssuedOn) return parseIsoDateOnly(ktaIssuedOn);
  return ktaStatus === "ISSUED" ? (fallbackIssuedOn ?? new Date()) : null;
}

async function resolveNextKtaValues(
  tx: Prisma.TransactionClient,
  params: UpdateKtaMetadataParams,
  fallbackIssuedOn: Date | null
): Promise<{ ktaNo: string | null; ktaIssuedOn: Date | null }> {
  const effectiveIssuedOn = resolveEffectiveIssuedOn(
    params.ktaStatus,
    params.ktaIssuedOn,
    fallbackIssuedOn
  );
  const trimmedNo = params.ktaNo?.trim() || null;

  if (params.ktaStatus === "ISSUED" && !trimmedNo) {
    return {
      ktaNo: await allocateGaplessKtaNo(tx, effectiveIssuedOn ?? new Date()),
      ktaIssuedOn: effectiveIssuedOn,
    };
  }
  if (trimmedNo) {
    const dup = await tx.member.findFirst({
      where: { id: { not: params.memberId }, ktaNo: trimmedNo, deletedAt: null },
      select: { id: true },
    });
    if (dup)
      throw new ConflictError("Nomor KTA sudah digunakan oleh anggota aktif lain.");
  }
  return { ktaNo: trimmedNo, ktaIssuedOn: effectiveIssuedOn };
}

export class MemberKtaRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async updateMediaAssetLink(params: {
    memberId: string;
    version: number;
    target: MemberAssetTarget;
    newAssetId: string | null;
  }): Promise<{ previousAssetId: string | null }> {
    return this.client.$transaction(async (tx) => {
      const existing = await tx.member.findFirst({
        where: { id: params.memberId, deletedAt: null },
        select: { id: true, version: true, photoAssetId: true, ktaPhotoAssetId: true },
      });
      if (!existing) throw new NotFoundError("Data anggota tidak ditemukan.");
      if (existing.version !== params.version) {
        throw new OptimisticMemberConcurrencyError();
      }

      const previousAssetId =
        params.target === "PHOTO" ? existing.photoAssetId : existing.ktaPhotoAssetId;

      const data =
        params.target === "PHOTO"
          ? { photoAssetId: params.newAssetId, version: { increment: 1 } }
          : { ktaPhotoAssetId: params.newAssetId, version: { increment: 1 } };

      const updated = await tx.member.updateMany({
        where: { id: params.memberId, version: params.version, deletedAt: null },
        data,
      });
      if (updated.count === 0) throw new OptimisticMemberConcurrencyError();

      return { previousAssetId };
    });
  }

  async updateKtaMetadata(
    params: UpdateKtaMetadataParams
  ): Promise<{ ktaNo: string | null; ktaIssuedOn: Date | null }> {
    try {
      return await this.client.$transaction(async (tx) => {
        const existing = await tx.member.findFirst({
          where: { id: params.memberId, deletedAt: null },
          select: { id: true, version: true, ktaIssuedOn: true },
        });
        if (!existing) throw new NotFoundError("Data anggota tidak ditemukan.");
        if (existing.version !== params.version) {
          throw new OptimisticMemberConcurrencyError();
        }

        const resolved = await resolveNextKtaValues(tx, params, existing.ktaIssuedOn);
        const updated = await tx.member.updateMany({
          where: { id: params.memberId, version: params.version, deletedAt: null },
          data: {
            ktaStatus: params.ktaStatus,
            ktaNo: resolved.ktaNo,
            ktaIssuedOn: resolved.ktaIssuedOn,
            version: { increment: 1 },
          },
        });
        if (updated.count === 0) throw new OptimisticMemberConcurrencyError();

        return resolved;
      });
    } catch (err: unknown) {
      rethrowMemberWriteError(err);
    }
  }
}

export const memberKtaRepository = new MemberKtaRepository();

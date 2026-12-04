import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import type { PrismaClient } from "@prisma/client";
import { parseIsoDateOnly } from "../lib/member-helpers";
import type { MemberAssetTarget } from "../schemas/kta-schemas";
import {
  OptimisticMemberConcurrencyError,
  rethrowMemberWriteError,
} from "./member-sequence";

export interface UpdateKtaMetadataParams {
  memberId: string;
  version: number;
  ktaStatus: "NOT_ISSUED" | "ISSUED";
  ktaNo: string | null;
  ktaIssuedOn: string | null;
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

  async updateKtaMetadata(params: UpdateKtaMetadataParams): Promise<void> {
    try {
      await this.client.$transaction(async (tx) => {
        const updated = await tx.member.updateMany({
          where: { id: params.memberId, version: params.version, deletedAt: null },
          data: {
            ktaStatus: params.ktaStatus,
            ktaNo: params.ktaNo,
            ktaIssuedOn: params.ktaIssuedOn ? parseIsoDateOnly(params.ktaIssuedOn) : null,
            version: { increment: 1 },
          },
        });
        if (updated.count === 0) throw new OptimisticMemberConcurrencyError();
      });
    } catch (err: unknown) {
      rethrowMemberWriteError(err);
    }
  }
}

export const memberKtaRepository = new MemberKtaRepository();

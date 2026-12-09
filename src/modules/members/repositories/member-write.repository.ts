import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { ConflictError, ValidationError } from "@/lib/errors";
import type { Prisma, PrismaClient } from "@prisma/client";
import { parseIsoDateOnly } from "../lib/member-helpers";
import {
  DuplicateNikError,
  OptimisticMemberConcurrencyError,
  allocateGaplessMemberNo,
  resolveNikColumns,
  rethrowMemberWriteError,
} from "./member-sequence";

export {
  DuplicateNikError,
  OptimisticMemberConcurrencyError,
  OverlappingPositionError,
  allocateGaplessMemberNo,
} from "./member-sequence";

export interface MemberCreatePayload {
  fullName: string;
  gender: "L" | "P" | null;
  birthPlace: string | null;
  birthDate: string | null;
  nik: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  joinedOn: string;
  showPublic: boolean;
  notes: string | null;
  positionId?: string | null | undefined;
  decreeRef?: string | null | undefined;
  ktaNo?: string | null | undefined;
}

async function prepareCreateRelations(
  tx: Prisma.TransactionClient,
  params: { ktaNo?: string | null | undefined; positionId?: string | null | undefined }
): Promise<string | null> {
  const ktaNo = params.ktaNo?.trim() ? params.ktaNo.trim() : null;
  if (ktaNo) {
    const dupKta = await tx.member.findFirst({
      where: { ktaNo, deletedAt: null },
      select: { id: true },
    });
    if (dupKta) {
      throw new ConflictError("Nomor KTA sudah digunakan oleh anggota aktif lain.");
    }
  }
  if (params.positionId) {
    const pos = await tx.memberPosition.findUnique({
      where: { id: params.positionId },
      select: { id: true, isActive: true },
    });
    if (!pos || !pos.isActive) {
      throw new ValidationError("Jabatan yang dipilih tidak ditemukan atau tidak aktif.");
    }
  }
  return ktaNo;
}

export interface MemberUpdatePayload extends MemberCreatePayload {
  memberId: string;
  version: number;
  nikMode: "KEEP" | "SET" | "CLEAR";
  status: "ACTIVE" | "INACTIVE" | "RESIGNED";
  leftOn: string | null;
}

export class MemberWriteRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async createMember(
    params: MemberCreatePayload
  ): Promise<{ id: string; memberNo: string; ktaNo: string | null }> {
    const memberId = randomUUID();
    const nikFields = params.nik
      ? resolveNikColumns(memberId, params.nik, "SET")
      : { nikEnc: null, nikBlindIndex: null };
    const joinedDate = parseIsoDateOnly(params.joinedOn);

    try {
      return await this.client.$transaction(
        async (tx) => {
          if (nikFields.nikBlindIndex) {
            const dup = await tx.member.findFirst({
              where: { nikBlindIndex: nikFields.nikBlindIndex, deletedAt: null },
              select: { id: true },
            });
            if (dup) throw new DuplicateNikError();
          }

          const ktaNo = await prepareCreateRelations(tx, params);
          const memberNo = await allocateGaplessMemberNo(tx);
          await tx.member.create({
            data: {
              id: memberId,
              memberNo,
              fullName: params.fullName,
              gender: params.gender,
              birthPlace: params.birthPlace,
              birthDate: params.birthDate ? parseIsoDateOnly(params.birthDate) : null,
              nikEnc: nikFields.nikEnc ?? null,
              nikBlindIndex: nikFields.nikBlindIndex ?? null,
              address: params.address,
              phone: params.phone,
              email: params.email,
              joinedOn: joinedDate,
              ktaNo,
              ktaStatus: ktaNo ? "ISSUED" : "NOT_ISSUED",
              ktaIssuedOn: ktaNo ? joinedDate : null,
              showPublic: params.showPublic,
              notes: params.notes,
            },
          });

          if (params.positionId) {
            await tx.memberPositionHistory.create({
              data: {
                memberId,
                positionId: params.positionId,
                startDate: joinedDate,
                decreeRef: params.decreeRef ?? null,
                notes: "Jabatan awal saat pendaftaran anggota",
              },
            });
          }

          return { id: memberId, memberNo, ktaNo };
        },
        { maxWait: 10000, timeout: 10000 }
      );
    } catch (err: unknown) {
      rethrowMemberWriteError(err);
    }
  }

  async updateMember(params: MemberUpdatePayload): Promise<void> {
    const effectiveMode =
      params.nikMode === "CLEAR" ? "CLEAR" : params.nik ? "SET" : "KEEP";
    const nikFields = resolveNikColumns(params.memberId, params.nik, effectiveMode);

    try {
      await this.client.$transaction(async (tx) => {
        if (nikFields.nikBlindIndex) {
          const dup = await tx.member.findFirst({
            where: {
              id: { not: params.memberId },
              nikBlindIndex: nikFields.nikBlindIndex,
              deletedAt: null,
            },
            select: { id: true },
          });
          if (dup) throw new DuplicateNikError();
        }

        const updated = await tx.member.updateMany({
          where: { id: params.memberId, version: params.version, deletedAt: null },
          data: {
            fullName: params.fullName,
            gender: params.gender,
            birthPlace: params.birthPlace,
            birthDate: params.birthDate ? parseIsoDateOnly(params.birthDate) : null,
            ...nikFields,
            address: params.address,
            phone: params.phone,
            email: params.email,
            status: params.status,
            joinedOn: parseIsoDateOnly(params.joinedOn),
            leftOn: params.leftOn ? parseIsoDateOnly(params.leftOn) : null,
            showPublic: params.showPublic,
            notes: params.notes,
            version: { increment: 1 },
          },
        });
        if (updated.count === 0) throw new OptimisticMemberConcurrencyError();
      });
    } catch (err: unknown) {
      rethrowMemberWriteError(err);
    }
  }

  async softDeleteMember(memberId: string, version: number): Promise<void> {
    await this.client.$transaction(async (tx) => {
      const updated = await tx.member.updateMany({
        where: { id: memberId, version, deletedAt: null },
        data: { deletedAt: new Date(), status: "INACTIVE", version: { increment: 1 } },
      });
      if (updated.count === 0) throw new OptimisticMemberConcurrencyError();
      await tx.user.updateMany({ where: { memberId }, data: { memberId: null } });
    });
  }

  async addPositionHistory(params: {
    memberId: string;
    positionId: string;
    startDate: string;
    endDate: string | null;
    decreeRef: string | null;
    notes: string | null;
  }): Promise<{ id: string }> {
    try {
      return await this.client.memberPositionHistory.create({
        data: {
          memberId: params.memberId,
          positionId: params.positionId,
          startDate: parseIsoDateOnly(params.startDate),
          endDate: params.endDate ? parseIsoDateOnly(params.endDate) : null,
          decreeRef: params.decreeRef,
          notes: params.notes,
        },
        select: { id: true },
      });
    } catch (err: unknown) {
      rethrowMemberWriteError(err);
    }
  }

  async endPositionHistory(params: {
    historyId: string;
    memberId: string;
    endDate: string;
  }): Promise<void> {
    const existing = await this.client.memberPositionHistory.findFirst({
      where: { id: params.historyId, memberId: params.memberId },
      select: { id: true, startDate: true },
    });
    if (!existing) throw new ValidationError("Riwayat jabatan tidak ditemukan.");

    const endDateObj = parseIsoDateOnly(params.endDate);
    if (endDateObj < existing.startDate) {
      throw new ValidationError(
        "Tanggal berakhir jabatan tidak boleh sebelum tanggal mulai."
      );
    }

    try {
      await this.client.memberPositionHistory.update({
        where: { id: params.historyId },
        data: { endDate: endDateObj },
      });
    } catch (err: unknown) {
      rethrowMemberWriteError(err);
    }
  }
}

export const memberWriteRepository = new MemberWriteRepository();

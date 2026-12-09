import { computeNikBlindIndex, decryptNik } from "@/lib/crypto";
import { writeAudit } from "@/modules/audit";
import { NotFoundError } from "@/lib/errors";
import { formatIsoDateOnly } from "../lib/member-helpers";
import { memberReadRepository } from "../repositories/member-read.repository";
import {
  memberWriteRepository,
  type MemberCreatePayload,
  type MemberUpdatePayload,
} from "../repositories/member-write.repository";
import type {
  MemberActorContext,
  MemberDetailRecord,
  MemberListQuery,
  MemberSummaryItem,
  PaginatedMembersResult,
} from "../types";

export interface MemberCreateInputDto {
  fullName: string;
  gender?: "L" | "P" | null | undefined;
  birthPlace?: string | null | undefined;
  birthDate?: string | null | undefined;
  nik?: string | null | undefined;
  address?: string | null | undefined;
  phone?: string | null | undefined;
  email?: string | null | undefined;
  joinedOn: string;
  showPublic?: boolean | undefined;
  notes?: string | null | undefined;
  positionId?: string | null | undefined;
  decreeRef?: string | null | undefined;
  ktaNo?: string | null | undefined;
}

export interface MemberUpdateInputDto extends MemberCreateInputDto {
  memberId: string;
  version: number;
  nikMode?: "KEEP" | "SET" | "CLEAR" | undefined;
  status: "ACTIVE" | "INACTIVE" | "RESIGNED";
  leftOn?: string | null | undefined;
}

function toCreateExtraFields(input: MemberCreateInputDto) {
  return {
    joinedOn: input.joinedOn,
    showPublic: input.showPublic ?? false,
    notes: input.notes ?? null,
    positionId: input.positionId ?? null,
    decreeRef: input.decreeRef ?? null,
    ktaNo: input.ktaNo ?? null,
  };
}

function toCreatePayload(input: MemberCreateInputDto): MemberCreatePayload {
  return {
    fullName: input.fullName,
    gender: input.gender ?? null,
    birthPlace: input.birthPlace ?? null,
    birthDate: input.birthDate ?? null,
    nik: input.nik ?? null,
    address: input.address ?? null,
    phone: input.phone ?? null,
    email: input.email ?? null,
    ...toCreateExtraFields(input),
  };
}

function toUpdatePayload(
  input: MemberUpdateInputDto,
  existingShowPublic: boolean
): MemberUpdatePayload {
  return {
    ...toCreatePayload(input),
    showPublic: input.showPublic ?? existingShowPublic,
    memberId: input.memberId,
    version: input.version,
    nikMode: input.nikMode ?? "KEEP",
    status: input.status,
    leftOn: input.leftOn ?? null,
  };
}

export class MemberService {
  async listMembers(query: MemberListQuery): Promise<PaginatedMembersResult> {
    return memberReadRepository.listMembers(query);
  }

  async countMembersWithoutKta(): Promise<number> {
    return memberReadRepository.countWithoutKta();
  }

  async listMembersForPrint(query: MemberListQuery): Promise<MemberSummaryItem[]> {
    return memberReadRepository.findAllForPrint(query);
  }

  async getMemberDetail(memberId: string): Promise<MemberDetailRecord> {
    const detail = await memberReadRepository.findDetailById(memberId);
    if (!detail) throw new NotFoundError("Data anggota tidak ditemukan.");
    return detail;
  }

  async findByExactNik(nik: string): Promise<MemberSummaryItem | null> {
    return memberReadRepository.findByNikBlindIndex(computeNikBlindIndex(nik));
  }

  async revealFullNik(
    memberId: string,
    actor: MemberActorContext
  ): Promise<{ nik: string }> {
    const row = await memberReadRepository.findEncryptedNikRow(memberId);
    if (!row) throw new NotFoundError("Data anggota tidak ditemukan.");
    if (!row.nikEnc) throw new NotFoundError("Anggota ini belum memiliki catatan NIK.");

    const nik = decryptNik(row.nikEnc, row.id);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "members.view_nik",
      entityType: "members",
      entityId: memberId,
      after: { memberNo: row.memberNo, viewedFullNik: true },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return { nik };
  }

  async createMember(
    input: MemberCreateInputDto,
    actor: MemberActorContext
  ): Promise<{ id: string; memberNo: string; ktaNo: string | null }> {
    const payload = toCreatePayload(input);
    const created = await memberWriteRepository.createMember(payload);

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "members.create",
      entityType: "members",
      entityId: created.id,
      after: {
        memberNo: created.memberNo,
        fullName: payload.fullName,
        hasNik: Boolean(payload.nik),
        positionId: payload.positionId ?? null,
        ktaNo: created.ktaNo,
        showPublic: payload.showPublic,
        joinedOn: payload.joinedOn,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return created;
  }

  async updateMember(
    input: MemberUpdateInputDto,
    actor: MemberActorContext
  ): Promise<void> {
    const existing = await memberReadRepository.findDetailById(input.memberId);
    if (!existing) throw new NotFoundError("Data anggota tidak ditemukan.");

    const payload = toUpdatePayload(input, existing.showPublic);
    await memberWriteRepository.updateMember(payload);

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "members.update",
      entityType: "members",
      entityId: input.memberId,
      before: {
        fullName: existing.fullName,
        status: existing.status,
        showPublic: existing.showPublic,
        hasNik: existing.hasNik,
        leftOn: formatIsoDateOnly(existing.leftOn),
      },
      after: {
        fullName: payload.fullName,
        status: payload.status,
        showPublic: payload.showPublic,
        nikUpdated: payload.nikMode !== "KEEP" || Boolean(payload.nik),
        leftOn: payload.leftOn ?? "",
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
  }

  async softDeleteMember(
    memberId: string,
    version: number,
    actor: MemberActorContext
  ): Promise<void> {
    const existing = await memberReadRepository.findDetailById(memberId);
    if (!existing) throw new NotFoundError("Data anggota tidak ditemukan.");

    await memberWriteRepository.softDeleteMember(memberId, version);

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "members.delete",
      entityType: "members",
      entityId: memberId,
      before: {
        memberNo: existing.memberNo,
        fullName: existing.fullName,
        status: existing.status,
      },
      after: { deletedAt: new Date().toISOString() },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
  }
}

export const memberService = new MemberService();

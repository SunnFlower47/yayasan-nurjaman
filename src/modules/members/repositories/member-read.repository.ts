import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { mapMemberToSummary } from "../lib/member-helpers";
import type {
  MemberDetailRecord,
  MemberListQuery,
  MemberSummaryItem,
  PaginatedMembersResult,
} from "../types";

const MEMBER_SUMMARY_SELECT = {
  id: true,
  memberNo: true,
  fullName: true,
  gender: true,
  nikEnc: true,
  phone: true,
  email: true,
  status: true,
  ktaNo: true,
  ktaStatus: true,
  ktaIssuedOn: true,
  photoAssetId: true,
  ktaPhotoAssetId: true,
  showPublic: true,
  joinedOn: true,
  leftOn: true,
  version: true,
  positionHistory: {
    where: { endDate: null },
    select: { endDate: true, position: { select: { name: true } } },
  },
} satisfies Prisma.MemberSelect;

function buildMemberWhere(query: MemberListQuery): Prisma.MemberWhereInput {
  const where: Prisma.MemberWhereInput = { deletedAt: null };
  if (query.status && query.status !== "ALL") {
    where.status = query.status;
  }
  if (query.ktaStatus && query.ktaStatus !== "ALL") {
    where.ktaStatus = query.ktaStatus;
  }
  if (query.positionId && query.positionId !== "ALL") {
    where.positionHistory = {
      some: { positionId: query.positionId, endDate: null },
    };
  }
  if (query.search) {
    where.OR = [
      { fullName: { contains: query.search, mode: "insensitive" } },
      { memberNo: { contains: query.search, mode: "insensitive" } },
    ];
  }
  return where;
}

export class MemberReadRepository {
  async listMembers(query: MemberListQuery): Promise<PaginatedMembersResult> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 15;
    const where = buildMemberWhere(query);

    const [totalItems, rows] = await Promise.all([
      db.member.count({ where }),
      db.member.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: [{ memberNo: "asc" }],
        select: MEMBER_SUMMARY_SELECT,
      }),
    ]);

    return {
      items: rows.map(mapMemberToSummary),
      totalItems,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
    };
  }

  async findByNikBlindIndex(blindIndex: string): Promise<MemberSummaryItem | null> {
    const row = await db.member.findFirst({
      where: { nikBlindIndex: blindIndex, deletedAt: null },
      select: MEMBER_SUMMARY_SELECT,
    });
    return row ? mapMemberToSummary(row) : null;
  }

  async findDetailById(memberId: string): Promise<MemberDetailRecord | null> {
    const row = await db.member.findFirst({
      where: { id: memberId, deletedAt: null },
      select: {
        ...MEMBER_SUMMARY_SELECT,
        birthPlace: true,
        birthDate: true,
        address: true,
        notes: true,
        createdAt: true,
        updatedAt: true,
        linkedUser: { select: { username: true } },
        positionHistory: {
          orderBy: [{ startDate: "desc" }],
          select: {
            id: true,
            positionId: true,
            startDate: true,
            endDate: true,
            decreeRef: true,
            notes: true,
            position: {
              select: { code: true, name: true, category: true },
            },
          },
        },
      },
    });
    if (!row) return null;

    const summary = mapMemberToSummary(row);
    return {
      ...summary,
      birthPlace: row.birthPlace,
      birthDate: row.birthDate,
      address: row.address,
      notes: row.notes,
      linkedUsername: row.linkedUser?.username ?? null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      positionHistory: row.positionHistory.map((h) => ({
        id: h.id,
        positionId: h.positionId,
        positionCode: h.position.code,
        positionName: h.position.name,
        positionCategory: h.position.category,
        startDate: h.startDate,
        endDate: h.endDate,
        decreeRef: h.decreeRef,
        notes: h.notes,
      })),
    };
  }

  async countWithoutKta(): Promise<number> {
    return db.member.count({
      where: { ktaStatus: "NOT_ISSUED", deletedAt: null },
    });
  }

  async findAllForExport(query: MemberListQuery) {
    const where = buildMemberWhere(query);
    return db.member.findMany({
      where,
      orderBy: [{ memberNo: "asc" }],
      take: 10000,
      select: {
        ...MEMBER_SUMMARY_SELECT,
        birthPlace: true,
        birthDate: true,
        address: true,
      },
    });
  }

  async findAllForPrint(query: MemberListQuery): Promise<MemberSummaryItem[]> {
    const where = buildMemberWhere(query);
    const rows = await db.member.findMany({
      where,
      orderBy: [{ memberNo: "asc" }],
      take: 5000,
      select: MEMBER_SUMMARY_SELECT,
    });
    return rows.map(mapMemberToSummary);
  }

  async findEncryptedNikRow(
    memberId: string
  ): Promise<{ id: string; memberNo: string; nikEnc: Uint8Array | null } | null> {
    return db.member.findFirst({
      where: { id: memberId, deletedAt: null },
      select: { id: true, memberNo: true, nikEnc: true },
    });
  }
}

export const memberReadRepository = new MemberReadRepository();

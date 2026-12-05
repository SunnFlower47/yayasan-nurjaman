import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import type {
  LinkableMemberOption,
  PaginatedUsersResult,
  UserDetailRecord,
  UserListQuery,
  UserSummaryItem,
} from "../types";

export function mapUserSummary(row: {
  id: string;
  username: string;
  name: string;
  email: string;
  status: "ACTIVE" | "DISABLED";
  mustChangePassword: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  version: number;
  twoFactorSecret: { confirmedAt: Date | null } | null;
  userRoles: { role: { code: string; name: string } }[];
}): UserSummaryItem {
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    email: row.email,
    status: row.status,
    mustChangePassword: row.mustChangePassword,
    lastLoginAt: row.lastLoginAt,
    createdAt: row.createdAt,
    version: row.version,
    hasTwoFactor: Boolean(row.twoFactorSecret?.confirmedAt),
    roles: row.userRoles.map((ur) => ur.role),
  };
}

function buildListWhere(query: UserListQuery): Prisma.UserWhereInput {
  const where: Prisma.UserWhereInput = { deletedAt: null };
  if (query.status && query.status !== "ALL") {
    where.status = query.status;
  }
  if (query.roleCode && query.roleCode !== "ALL") {
    where.userRoles = { some: { role: { code: query.roleCode } } };
  }
  if (query.search) {
    where.OR = [
      { username: { contains: query.search, mode: "insensitive" } },
      { name: { contains: query.search, mode: "insensitive" } },
      { email: { contains: query.search, mode: "insensitive" } },
    ];
  }
  return where;
}

export class UserAdminReadRepository {
  async listUsers(query: UserListQuery): Promise<PaginatedUsersResult> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 15;
    const where = buildListWhere(query);

    const [totalItems, rows] = await Promise.all([
      db.user.count({ where }),
      db.user.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: [{ createdAt: "desc" }],
        select: {
          id: true,
          username: true,
          name: true,
          email: true,
          status: true,
          mustChangePassword: true,
          lastLoginAt: true,
          createdAt: true,
          version: true,
          twoFactorSecret: { select: { confirmedAt: true } },
          userRoles: {
            select: { role: { select: { code: true, name: true } } },
            orderBy: { role: { code: "asc" } },
          },
        },
      }),
    ]);

    return {
      items: rows.map(mapUserSummary),
      totalItems,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
    };
  }

  async findDetailById(
    userId: string
  ): Promise<Omit<UserDetailRecord, "activeSessions"> | null> {
    const row = await db.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        status: true,
        mustChangePassword: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        passwordChangedAt: true,
        memberId: true,
        member: { select: { id: true, memberNo: true, fullName: true } },
        version: true,
        twoFactorSecret: { select: { confirmedAt: true } },
        userRoles: {
          select: { role: { select: { code: true, name: true } } },
          orderBy: { role: { code: "asc" } },
        },
      },
    });
    if (!row) return null;
    return {
      ...mapUserSummary(row),
      memberId: row.memberId,
      linkedMember: row.member,
      passwordChangedAt: row.passwordChangedAt,
      updatedAt: row.updatedAt,
    };
  }

  async listAvailableMembers(
    currentMemberId: string | null
  ): Promise<LinkableMemberOption[]> {
    return db.member.findMany({
      where: {
        deletedAt: null,
        OR: [{ linkedUser: null }, ...(currentMemberId ? [{ id: currentMemberId }] : [])],
      },
      orderBy: [{ memberNo: "asc" }],
      select: { id: true, memberNo: true, fullName: true },
    });
  }

  async findConflictingCredentials(
    username: string | null,
    email: string,
    excludeUserId?: string
  ): Promise<{ id: string; username: string; email: string } | null> {
    const orFilters: Prisma.UserWhereInput[] = [
      { email: { equals: email, mode: "insensitive" } },
    ];
    if (username) {
      orFilters.push({ username: { equals: username, mode: "insensitive" } });
    }
    return db.user.findFirst({
      where: {
        deletedAt: null,
        ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
        OR: orFilters,
      },
      select: { id: true, username: true, email: true },
    });
  }
}

export const userAdminReadRepository = new UserAdminReadRepository();

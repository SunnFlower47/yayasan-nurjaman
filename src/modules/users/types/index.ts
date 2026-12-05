import type { ActiveSessionSummary } from "@/modules/auth";

export interface UserRoleBadge {
  code: string;
  name: string;
}

export interface UserListQuery {
  search?: string | undefined;
  status?: "ACTIVE" | "DISABLED" | "ALL" | undefined;
  roleCode?: string | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
}

export interface UserSummaryItem {
  id: string;
  username: string;
  name: string;
  email: string;
  status: "ACTIVE" | "DISABLED";
  mustChangePassword: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  version: number;
  hasTwoFactor: boolean;
  roles: UserRoleBadge[];
}

export interface PaginatedUsersResult {
  items: UserSummaryItem[];
  totalItems: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface LinkableMemberOption {
  id: string;
  memberNo: string;
  fullName: string;
}

export interface UserDetailRecord extends UserSummaryItem {
  memberId: string | null;
  linkedMember: LinkableMemberOption | null;
  passwordChangedAt: Date;
  updatedAt: Date;
  activeSessions: ActiveSessionSummary[];
}

export interface RoleMatrixItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissionCodes: string[];
  userCount: number;
}

export interface PermissionCatalogItem {
  id: string;
  code: string;
  module: string;
  action: string;
  description: string | null;
}

export interface UserActorContext {
  actorUserId: string;
  actorUsername: string;
  ip?: string | undefined;
  userAgent?: string | undefined;
  requestId?: string | undefined;
}

export interface UserMutationResult<T = undefined> {
  success: boolean;
  data?: T | undefined;
  error?: string | undefined;
  requiresReauth?: boolean | undefined;
}

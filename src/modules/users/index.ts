/**
 * src/modules/users/index.ts
 * Public API modul Manajemen Pengguna & Peran (Fase 2b).
 */

export type {
  UserRoleBadge,
  UserListQuery,
  UserSummaryItem,
  PaginatedUsersResult,
  LinkableMemberOption,
  UserDetailRecord,
  RoleMatrixItem,
  PermissionCatalogItem,
  UserActorContext,
  UserMutationResult,
} from "./types";

export {
  userQuerySchema,
  createUserSchema,
  updateUserSchema,
  toggleUserStatusSchema,
  updateRolePermissionsSchema,
  linkUserMemberSchema,
  type CreateUserInput,
  type UpdateUserInput,
  type ToggleUserStatusInput,
  type UpdateRolePermissionsInput,
  type LinkUserMemberInput,
} from "./schemas/user-schemas";

export { generateTemporaryPassword } from "./lib/temp-password";
export {
  ensureNotLastSuperAdminChange,
  ensureNotSelfMutation,
  haveSameStringSet,
  isSuperAdminRoleModified,
} from "./services/user-security-guards";

export {
  OptimisticUserConcurrencyError,
  LastSuperAdminError,
  UserAdminRepository,
} from "./repositories/user-admin.repository";
export { userAdminService, UserAdminService } from "./services/user-admin.service";
export {
  userCredentialAdminService,
  UserCredentialAdminService,
} from "./services/user-credential-admin.service";
export { roleAdminService, RoleAdminService } from "./services/role-admin.service";

export {
  createUserAction,
  updateUserAction,
  toggleUserStatusAction,
  updateUserMemberLinkAction,
} from "./actions/user-mutations.action";
export {
  resetUserPasswordAction,
  resetUserTwoFactorAction,
  revokeUserSessionAction,
  revokeAllUserSessionsAction,
} from "./actions/user-security.action";
export { updateRolePermissionsAction } from "./actions/role-matrix.action";

export { UserTableView } from "./components/UserTableView";
export { CreateUserPageView } from "./components/CreateUserPageView";
export { UserDetailView } from "./components/UserDetailView";
export { RoleMatrixView } from "./components/RoleMatrixView";

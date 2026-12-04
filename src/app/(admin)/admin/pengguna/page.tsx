import type { Metadata } from "next";
import { hasPermission, reauthenticateAction, requirePermission } from "@/modules/auth";
import {
  roleAdminService,
  userAdminService,
  userQuerySchema,
  UserTableView,
} from "@/modules/users";

export const metadata: Metadata = {
  title: "Manajemen Pengguna | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePermission("users.view", { httpForbidden: true });
  const resolved = await searchParams;
  const parsed = userQuerySchema.safeParse({
    search: typeof resolved["search"] === "string" ? resolved["search"] : undefined,
    status: typeof resolved["status"] === "string" ? resolved["status"] : undefined,
    roleCode: typeof resolved["roleCode"] === "string" ? resolved["roleCode"] : undefined,
    page: typeof resolved["page"] === "string" ? resolved["page"] : undefined,
  });

  const filters = parsed.success
    ? parsed.data
    : { status: "ALL" as const, page: 1, pageSize: 15 };

  const [result, matrix, canCreate, canManageSuperAdmin] = await Promise.all([
    userAdminService.listUsers(filters),
    roleAdminService.getRoleMatrix(),
    hasPermission(ctx.sessionWithUser.userId, "users.create"),
    hasPermission(ctx.sessionWithUser.userId, "users.manage_super_admin"),
  ]);

  return (
    <UserTableView
      result={result}
      roles={matrix.roles}
      filters={{
        search: filters.search ?? "",
        status: filters.status ?? "ALL",
        roleCode: filters.roleCode ?? "ALL",
      }}
      canCreate={canCreate}
      canManageSuperAdmin={canManageSuperAdmin}
      onReauthenticate={reauthenticateAction}
    />
  );
}

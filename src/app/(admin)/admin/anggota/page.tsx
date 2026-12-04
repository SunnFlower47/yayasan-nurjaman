import type { Metadata } from "next";
import { hasPermission, reauthenticateAction, requirePermission } from "@/modules/auth";
import {
  memberQuerySchema,
  memberService,
  MemberTableView,
  positionService,
} from "@/modules/members";

export const metadata: Metadata = {
  title: "Data Anggota | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function pickStringParam(
  resolved: Record<string, string | string[] | undefined>,
  key: string
): string | undefined {
  const val = resolved[key];
  return typeof val === "string" ? val : undefined;
}

export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePermission("members.view", { httpForbidden: true });
  const resolved = await searchParams;
  const parsed = memberQuerySchema.safeParse({
    search: pickStringParam(resolved, "search"),
    status: pickStringParam(resolved, "status"),
    positionId: pickStringParam(resolved, "positionId"),
    ktaStatus: pickStringParam(resolved, "ktaStatus"),
    page: pickStringParam(resolved, "page"),
  });

  const filters = parsed.success
    ? parsed.data
    : { status: "ALL" as const, ktaStatus: "ALL" as const, page: 1, pageSize: 15 };

  const [
    result,
    positions,
    canCreate,
    canImport,
    canExport,
    canViewNik,
    notIssuedKtaCount,
  ] = await Promise.all([
    memberService.listMembers(filters),
    positionService.listPositions(),
    hasPermission(ctx.sessionWithUser.userId, "members.create"),
    hasPermission(ctx.sessionWithUser.userId, "members.import"),
    hasPermission(ctx.sessionWithUser.userId, "members.export"),
    hasPermission(ctx.sessionWithUser.userId, "members.view_nik"),
    memberService.countMembersWithoutKta(),
  ]);

  return (
    <MemberTableView
      result={result}
      positions={positions}
      filters={{
        search: filters.search ?? "",
        status: filters.status ?? "ALL",
        positionId: filters.positionId ?? "ALL",
        ktaStatus: filters.ktaStatus ?? "ALL",
      }}
      permissions={{ canCreate, canImport, canExport, canViewNik }}
      notIssuedKtaCount={notIssuedKtaCount}
      onReauthenticate={reauthenticateAction}
    />
  );
}

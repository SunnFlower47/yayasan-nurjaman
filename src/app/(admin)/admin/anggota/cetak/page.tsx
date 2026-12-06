import type { Metadata } from "next";
import { requirePermission } from "@/modules/auth";
import { foundationProfileService } from "@/modules/foundation-profile";
import { memberQuerySchema, memberService, PrintMembersView } from "@/modules/members";

export const metadata: Metadata = {
  title: "Cetak Daftar Anggota | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function pickStr(
  resolved: Record<string, string | string[] | undefined>,
  key: string
): string | undefined {
  const val = resolved[key];
  return typeof val === "string" ? val : undefined;
}

export default async function PrintMembersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("members.view", { httpForbidden: true });
  await requirePermission("members.export", { httpForbidden: true });

  const resolved = await searchParams;
  const parsed = memberQuerySchema.safeParse({
    search: pickStr(resolved, "search"),
    status: pickStr(resolved, "status"),
    positionId: pickStr(resolved, "positionId"),
    ktaStatus: pickStr(resolved, "ktaStatus"),
  });

  const filters = parsed.success
    ? parsed.data
    : { status: "ALL" as const, ktaStatus: "ALL" as const };

  const [members, foundation] = await Promise.all([
    memberService.listMembersForPrint(filters),
    foundationProfileService.getPublicProfileInfo(),
  ]);

  return (
    <PrintMembersView
      members={members}
      printedAt={new Date().toISOString().slice(0, 10)}
      foundationName={foundation.name}
      foundationAddress={foundation.address}
      foundationLogoUrl={foundation.logoUrl}
    />
  );
}

import type { Metadata } from "next";
import { hasPermission, requirePermission } from "@/modules/auth";
import { PartiesManagerView, partyCategoryService } from "@/modules/finance";

export const metadata: Metadata = {
  title: "Pihak Terkait & Donor | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PartiesPage() {
  const ctx = await requirePermission("finance.view", { httpForbidden: true });
  const [parties, canManage] = await Promise.all([
    partyCategoryService.listParties(),
    hasPermission(ctx.sessionWithUser.userId, "finance.manage_parties"),
  ]);

  return <PartiesManagerView parties={parties} canManage={canManage} />;
}

import type { Metadata } from "next";
import { hasPermission, requirePermission } from "@/modules/auth";
import {
  RestrictedFundsView,
  partyCategoryService,
  restrictedFundService,
} from "@/modules/finance";

export const metadata: Metadata = {
  title: "Dana Terikat | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function RestrictedFundsPage() {
  const ctx = await requirePermission("finance.view", { httpForbidden: true });
  const userId = ctx.sessionWithUser.userId;
  const [funds, releases, parties, canManageFunds, canReleaseFunds] = await Promise.all([
    restrictedFundService.listFunds(),
    restrictedFundService.listReleases(),
    partyCategoryService.listParties(),
    hasPermission(userId, "finance.manage_funds"),
    hasPermission(userId, "finance.release_funds"),
  ]);

  return (
    <RestrictedFundsView
      funds={funds}
      releases={releases}
      parties={parties}
      canManageFunds={canManageFunds}
      canReleaseFunds={canReleaseFunds}
    />
  );
}

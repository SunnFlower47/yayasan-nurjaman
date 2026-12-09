import type { Metadata } from "next";
import { hasPermission, requirePermission } from "@/modules/auth";
import {
  InKindDonationsView,
  coaService,
  inKindService,
  partyCategoryService,
} from "@/modules/finance";

export const metadata: Metadata = {
  title: "Donasi Non-Kas | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function InKindDonationsPage() {
  const ctx = await requirePermission("finance.view", { httpForbidden: true });
  const [donations, accounts, parties, canManage] = await Promise.all([
    inKindService.listDonations(),
    coaService.listAccounts(),
    partyCategoryService.listParties(),
    hasPermission(ctx.sessionWithUser.userId, "finance.manage_in_kind"),
  ]);

  return (
    <InKindDonationsView
      donations={donations}
      accounts={accounts}
      parties={parties}
      canManage={canManage}
    />
  );
}

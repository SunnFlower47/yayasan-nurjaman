import type { Metadata } from "next";
import { hasPermission, requirePermission } from "@/modules/auth";
import { CoaManagerView, coaService } from "@/modules/finance";

export const metadata: Metadata = {
  title: "Bagan Akun (COA) & Kas | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CoaPage() {
  const ctx = await requirePermission("coa.view", { httpForbidden: true });
  const [accounts, cashBanks, canManage] = await Promise.all([
    coaService.listAccounts(),
    coaService.listCashBankAccounts(),
    hasPermission(ctx.sessionWithUser.userId, "coa.manage"),
  ]);

  return (
    <CoaManagerView accounts={accounts} cashBanks={cashBanks} canManage={canManage} />
  );
}

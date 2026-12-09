import type { Metadata } from "next";
import { hasPermission, requirePermission } from "@/modules/auth";
import {
  BudgetManagerView,
  budgetService,
  coaService,
  periodService,
} from "@/modules/finance";

export const metadata: Metadata = {
  title: "Anggaran & Realisasi | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function BudgetPage() {
  const ctx = await requirePermission("finance.view", { httpForbidden: true });
  const [versions, fiscalYears, accounts, canManage] = await Promise.all([
    budgetService.listBudgetVersions(),
    periodService.listFiscalYears(),
    coaService.listAccounts(),
    hasPermission(ctx.sessionWithUser.userId, "finance.manage_budgets"),
  ]);

  return (
    <BudgetManagerView
      versions={versions}
      fiscalYears={fiscalYears}
      accounts={accounts}
      canManage={canManage}
    />
  );
}

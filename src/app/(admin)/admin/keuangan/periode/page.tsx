import type { Metadata } from "next";
import { hasPermission, reauthenticateAction, requirePermission } from "@/modules/auth";
import { PeriodsManagerView, periodService } from "@/modules/finance";

export const metadata: Metadata = {
  title: "Tahun Buku & Periode Akuntansi | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PeriodsPage() {
  const ctx = await requirePermission("finance.view", { httpForbidden: true });
  const [fiscalYears, logs, canClose, canReopen] = await Promise.all([
    periodService.listFiscalYears(),
    periodService.listPeriodLogs(),
    hasPermission(ctx.sessionWithUser.userId, "period.close"),
    hasPermission(ctx.sessionWithUser.userId, "period.reopen"),
  ]);

  return (
    <PeriodsManagerView
      fiscalYears={fiscalYears}
      logs={logs}
      canClose={canClose}
      canReopen={canReopen}
      onReauthenticate={reauthenticateAction}
    />
  );
}

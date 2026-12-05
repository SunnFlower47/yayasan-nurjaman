import type { Metadata } from "next";
import { requirePermission } from "@/modules/auth";
import { journalService, TrialBalanceView } from "@/modules/finance";

export const metadata: Metadata = {
  title: "Neraca Saldo | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function TrialBalancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("finance.view", { httpForbidden: true });
  const resolved = await searchParams;
  const rawDate = typeof resolved["asOfDate"] === "string" ? resolved["asOfDate"] : "";
  const asOfDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : "";

  const report = await journalService.getTrialBalance(asOfDate || undefined);
  return <TrialBalanceView report={report} asOfDate={asOfDate} />;
}

import type { Metadata } from "next";
import { z } from "zod";
import { requirePermission } from "@/modules/auth";
import { coaService, GeneralLedgerView, journalService } from "@/modules/finance";

export const metadata: Metadata = {
  title: "Buku Besar | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function pickStr(v: string | string[] | undefined): string {
  return typeof v === "string" ? v : "";
}

export default async function GeneralLedgerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("finance.view", { httpForbidden: true });
  const resolved = await searchParams;
  const accounts = await coaService.listAccounts();
  const postable = accounts.filter((a) => a.isPostable);

  const reqAcc = pickStr(resolved["accountId"]);
  const selectedAccountId = z.string().uuid().safeParse(reqAcc).success
    ? reqAcc
    : (postable[0]?.id ?? "");

  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  const rawStart = pickStr(resolved["startDate"]);
  const rawEnd = pickStr(resolved["endDate"]);
  const startDate = dateRe.test(rawStart) ? rawStart : "";
  const endDate = dateRe.test(rawEnd) ? rawEnd : "";

  const rows = selectedAccountId
    ? await journalService.getGeneralLedger({
        accountId: selectedAccountId,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      })
    : [];

  return (
    <GeneralLedgerView
      accounts={accounts}
      selectedAccountId={selectedAccountId}
      startDate={startDate}
      endDate={endDate}
      rows={rows}
    />
  );
}

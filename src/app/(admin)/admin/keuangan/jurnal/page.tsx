import type { Metadata } from "next";
import { hasPermission, requirePermission } from "@/modules/auth";
import { coaService, JournalListView, journalService } from "@/modules/finance";

export const metadata: Metadata = {
  title: "Jurnal Umum | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function JournalsPage() {
  const ctx = await requirePermission("finance.view", { httpForbidden: true });
  const [list, accounts, canCreate] = await Promise.all([
    journalService.listEntries(),
    coaService.listAccounts(),
    hasPermission(ctx.sessionWithUser.userId, "journal.create"),
  ]);

  return (
    <JournalListView entries={list.items} accounts={accounts} canCreate={canCreate} />
  );
}

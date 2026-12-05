import type { Metadata } from "next";
import { hasPermission, requirePermission } from "@/modules/auth";
import {
  TransactionsView,
  coaService,
  partyCategoryService,
  transactionService,
} from "@/modules/finance";

export const metadata: Metadata = {
  title: "Transaksi Operasional | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const ctx = await requirePermission("finance.view", { httpForbidden: true });
  const [transactions, cashBanks, categories, parties, canCreate] = await Promise.all([
    transactionService.listTransactions(),
    coaService.listCashBankAccounts(),
    partyCategoryService.listCategories(true),
    partyCategoryService.listParties(),
    hasPermission(ctx.sessionWithUser.userId, "finance.create"),
  ]);

  return (
    <TransactionsView
      transactions={transactions}
      cashBanks={cashBanks}
      categories={categories}
      parties={parties}
      canCreate={canCreate}
    />
  );
}

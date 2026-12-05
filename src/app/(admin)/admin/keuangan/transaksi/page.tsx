import type { Metadata } from "next";
import { hasPermission, requirePermission } from "@/modules/auth";
import {
  TransactionsView,
  coaService,
  partyCategoryService,
  restrictedFundService,
  transactionService,
} from "@/modules/finance";

export const metadata: Metadata = {
  title: "Transaksi Operasional | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const ctx = await requirePermission("finance.view", { httpForbidden: true });
  const [transactions, cashBanks, categories, parties, restrictedFunds, canCreate] =
    await Promise.all([
      transactionService.listTransactions(),
      coaService.listCashBankAccounts(),
      partyCategoryService.listCategories(true),
      partyCategoryService.listParties(),
      restrictedFundService.listFunds(),
      hasPermission(ctx.sessionWithUser.userId, "finance.create"),
    ]);

  return (
    <TransactionsView
      transactions={transactions}
      cashBanks={cashBanks}
      categories={categories}
      parties={parties}
      restrictedFunds={restrictedFunds}
      canCreate={canCreate}
    />
  );
}

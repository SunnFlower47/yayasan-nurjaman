import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasPermission, reauthenticateAction, requirePermission } from "@/modules/auth";
import { TransactionDetailView, transactionService } from "@/modules/finance";

export const metadata: Metadata = {
  title: "Detail Transaksi | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePermission("finance.view", { httpForbidden: true });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const transaction = await transactionService.getTransactionById(id);
  if (!transaction) notFound();

  const userId = ctx.sessionWithUser.userId;
  const [canCreate, canPost, canApprove, canVoid] = await Promise.all([
    hasPermission(userId, "finance.create"),
    hasPermission(userId, "journal.post"),
    hasPermission(userId, "finance.approve"),
    hasPermission(userId, "journal.void"),
  ]);

  return (
    <TransactionDetailView
      transaction={transaction}
      canCreate={canCreate}
      canPost={canPost}
      canApprove={canApprove}
      canVoid={canVoid}
      onReauthenticate={reauthenticateAction}
    />
  );
}

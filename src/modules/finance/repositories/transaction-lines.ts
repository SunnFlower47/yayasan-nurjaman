import { ValidationError } from "@/lib/errors";
import type { PostedJournalLineInput } from "./journal.repository";

export function buildTransactionJournalLines(txn: {
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: bigint;
  description: string;
  netAssetClass: "WITHOUT_RESTRICTION" | "WITH_RESTRICTION" | null;
  partyId: string | null;
  restrictedFundId: string | null;
  projectId: string | null;
  cashBankAccount: { accountId: string };
  counterAccount: { accountId: string } | null;
  category: { accountId: string } | null;
}): PostedJournalLineInput[] {
  const shared = {
    memo: txn.description,
    partyId: txn.partyId,
    restrictedFundId: txn.restrictedFundId,
    projectId: txn.projectId,
  };
  if (txn.type === "TRANSFER") {
    if (!txn.counterAccount)
      throw new ValidationError("Rekening tujuan transfer wajib ada.");
    return [
      {
        ...shared,
        accountId: txn.counterAccount.accountId,
        debit: txn.amount,
        credit: 0n,
      },
      {
        ...shared,
        accountId: txn.cashBankAccount.accountId,
        debit: 0n,
        credit: txn.amount,
      },
    ];
  }
  if (!txn.category) throw new ValidationError("Kategori transaksi wajib dipilih.");
  const nac = txn.netAssetClass ?? "WITHOUT_RESTRICTION";
  if (txn.type === "INCOME") {
    return [
      {
        ...shared,
        accountId: txn.cashBankAccount.accountId,
        debit: txn.amount,
        credit: 0n,
      },
      {
        ...shared,
        accountId: txn.category.accountId,
        debit: 0n,
        credit: txn.amount,
        netAssetClass: nac,
      },
    ];
  }
  return [
    {
      ...shared,
      accountId: txn.category.accountId,
      debit: txn.amount,
      credit: 0n,
      netAssetClass: nac,
    },
    {
      ...shared,
      accountId: txn.cashBankAccount.accountId,
      debit: 0n,
      credit: txn.amount,
    },
  ];
}

export function buildReversalLinesFromEntry(
  lines: {
    accountId: string;
    debit: bigint;
    credit: bigint;
    memo: string | null;
    netAssetClass: "WITHOUT_RESTRICTION" | "WITH_RESTRICTION" | null;
    restrictedFundId: string | null;
    projectId: string | null;
    partyId: string | null;
  }[],
  txnLabel: string
): PostedJournalLineInput[] {
  return lines.map((l) => ({
    accountId: l.accountId,
    debit: l.credit,
    credit: l.debit,
    memo: l.memo ? `[Pembalik] ${l.memo}` : `[Pembalik ${txnLabel}]`,
    netAssetClass: l.netAssetClass,
    restrictedFundId: l.restrictedFundId,
    projectId: l.projectId,
    partyId: l.partyId,
  }));
}

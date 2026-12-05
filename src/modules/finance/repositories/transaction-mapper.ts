import type { Prisma } from "@prisma/client";
import {
  formatIsoDateOnly,
  formatTimestampIso,
  parseIsoDateOnly,
} from "../lib/date-utils";
import type { CreateTransactionInput } from "../schemas/transaction-schemas";
import type { ApprovalRequestItem, FinancialTransactionItem } from "../types";

export const TXN_DETAIL_INCLUDE = {
  cashBankAccount: { select: { name: true, accountId: true } },
  counterAccount: { select: { name: true, accountId: true } },
  category: { select: { name: true, accountId: true } },
  party: { select: { name: true } },
  journalEntry: { select: { id: true, entryNo: true } },
  creator: { select: { name: true } },
  attachments: {
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      mediaAsset: {
        select: { id: true, originalName: true, mime: true, sizeBytes: true },
      },
    },
  },
  approvalRequests: {
    orderBy: [{ requestedAt: "desc" }],
    include: {
      policy: {
        select: {
          name: true,
          requiredRoleId: true,
          stepsRequired: true,
          forbidSelfApproval: true,
          requiredRole: { select: { name: true } },
        },
      },
      requester: { select: { name: true } },
      actions: {
        orderBy: [{ stepNo: "asc" }, { decidedAt: "asc" }],
        include: { actor: { select: { name: true } } },
      },
    },
  },
} satisfies Prisma.FinancialTransactionInclude;

type ApprovalReqShape = Prisma.ApprovalRequestGetPayload<{
  include: {
    policy: {
      select: {
        name: true;
        requiredRoleId: true;
        stepsRequired: true;
        forbidSelfApproval: true;
        requiredRole: { select: { name: true } };
      };
    };
    requester: { select: { name: true } };
    actions: { include: { actor: { select: { name: true } } } };
  };
}> & {
  transaction?: {
    type: "INCOME" | "EXPENSE" | "TRANSFER";
    txnDate: Date;
    amount: bigint;
    description: string;
  } | null;
};

export type TxnWithIncludes = Prisma.FinancialTransactionGetPayload<{
  include: typeof TXN_DETAIL_INCLUDE;
}>;

export function mapApprovalRequest(req: ApprovalReqShape): ApprovalRequestItem {
  return {
    id: req.id,
    transactionId: req.transactionId,
    journalEntryId: req.journalEntryId,
    policyId: req.policyId,
    policyName: req.policy.name,
    requiredRoleId: req.policy.requiredRoleId,
    requiredRoleName: req.policy.requiredRole.name,
    stepsRequired: req.policy.stepsRequired,
    forbidSelfApproval: req.policy.forbidSelfApproval,
    requestedBy: req.requestedBy,
    requesterName: req.requester.name,
    requestedAt: formatTimestampIso(req.requestedAt) ?? "",
    status: req.status,
    decidedAt: req.decidedAt ? formatTimestampIso(req.decidedAt) : null,
    actions: req.actions.map((a) => ({
      id: a.id,
      stepNo: a.stepNo,
      actorUserId: a.actorUserId,
      actorName: a.actor.name,
      decision: a.decision,
      comment: a.comment,
      decidedAt: formatTimestampIso(a.decidedAt) ?? "",
    })),
    ...(req.transaction
      ? {
          transactionSummary: {
            type: req.transaction.type,
            txnDate: formatIsoDateOnly(req.transaction.txnDate),
            amount: req.transaction.amount.toString(),
            description: req.transaction.description,
          },
        }
      : {}),
  };
}

export function mapTransaction(row: TxnWithIncludes): FinancialTransactionItem {
  return {
    id: row.id,
    txnNo: row.txnNo,
    type: row.type,
    txnDate: formatIsoDateOnly(row.txnDate),
    cashBankAccountId: row.cashBankAccountId,
    cashBankAccountName: row.cashBankAccount.name,
    counterAccountId: row.counterAccountId,
    counterAccountName: row.counterAccount?.name ?? null,
    categoryId: row.categoryId,
    categoryName: row.category?.name ?? null,
    partyId: row.partyId,
    partyName: row.party?.name ?? null,
    projectId: row.projectId,
    restrictedFundId: row.restrictedFundId,
    restrictedFundName: null,
    netAssetClass: row.netAssetClass,
    amount: row.amount.toString(),
    description: row.description,
    referenceNo: row.referenceNo,
    status: row.status,
    journalEntryId: row.journalEntryId,
    journalEntryNo: row.journalEntry?.entryNo ?? null,
    createdBy: row.createdBy,
    createdByName: row.creator.name,
    postedAt: row.postedAt ? formatTimestampIso(row.postedAt) : null,
    voidReason: row.voidReason,
    version: row.version,
    attachments: row.attachments.map((att) => ({
      id: att.id,
      mediaAssetId: att.mediaAssetId,
      originalName: att.mediaAsset.originalName,
      mime: att.mediaAsset.mime,
      sizeBytes: att.mediaAsset.sizeBytes.toString(),
      description: att.description,
      sortOrder: att.sortOrder,
    })),
    approvalRequests: row.approvalRequests.map((r) => mapApprovalRequest(r)),
  };
}

function opt<T>(val: T | undefined | null): T | null {
  return val ?? null;
}

export function buildTxnWriteFields(
  input: CreateTransactionInput,
  actorUserId: string
): Prisma.FinancialTransactionUncheckedCreateInput {
  const isTransfer = input.type === "TRANSFER";
  return {
    type: input.type,
    txnDate: parseIsoDateOnly(input.txnDate),
    cashBankAccountId: input.cashBankAccountId,
    counterAccountId: isTransfer ? opt(input.counterAccountId) : null,
    categoryId: isTransfer ? null : opt(input.categoryId),
    partyId: opt(input.partyId),
    projectId: opt(input.projectId),
    restrictedFundId: opt(input.restrictedFundId),
    netAssetClass: isTransfer ? null : opt(input.netAssetClass),
    amount: input.amount,
    description: input.description,
    referenceNo: opt(input.referenceNo),
    status: "DRAFT",
    createdBy: actorUserId,
  };
}

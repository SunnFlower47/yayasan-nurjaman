import type { NetAssetClassValue } from "./index";

export type TransactionCategoryTypeValue = "INCOME" | "EXPENSE";
export type TransactionTypeValue = "INCOME" | "EXPENSE" | "TRANSFER";
export type TransactionStatusValue =
  "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "POSTED" | "REJECTED" | "VOID";

export type ApprovalAppliesToValue =
  "INCOME" | "EXPENSE" | "TRANSFER" | "MANUAL_JOURNAL" | "VOID";
export type ApprovalRequestStatusValue =
  "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
export type ApprovalDecisionValue = "APPROVE" | "REJECT";

export interface PartyItem {
  id: string;
  name: string;
  isDonor: boolean;
  isVendor: boolean;
  isBeneficiary: boolean;
  taxIdMask: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
}

export interface TransactionCategoryItem {
  id: string;
  type: TransactionCategoryTypeValue;
  name: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  defaultNetAssetClass: NetAssetClassValue | null;
  sortOrder: number;
  isActive: boolean;
}

export interface TransactionAttachmentItem {
  id: string;
  mediaAssetId: string;
  originalName: string;
  mime: string;
  sizeBytes: string;
  description: string | null;
  sortOrder: number;
}

export interface ApprovalPolicyItem {
  id: string;
  name: string;
  appliesTo: ApprovalAppliesToValue;
  minAmount: string;
  maxAmount: string | null;
  requiredRoleId: string;
  requiredRoleCode: string;
  requiredRoleName: string;
  stepsRequired: number;
  forbidSelfApproval: boolean;
  priority: number;
  isActive: boolean;
}

export interface ApprovalActionItem {
  id: string;
  stepNo: number;
  actorUserId: string;
  actorName: string;
  decision: ApprovalDecisionValue;
  comment: string | null;
  decidedAt: string;
}

export interface ApprovalRequestItem {
  id: string;
  transactionId: string | null;
  journalEntryId: string | null;
  policyId: string;
  policyName: string;
  requiredRoleId: string;
  requiredRoleName: string;
  stepsRequired: number;
  forbidSelfApproval: boolean;
  requestedBy: string;
  requesterName: string;
  requestedAt: string;
  status: ApprovalRequestStatusValue;
  decidedAt: string | null;
  actions: ApprovalActionItem[];
  transactionSummary?: {
    type: TransactionTypeValue;
    txnDate: string;
    amount: string;
    description: string;
  };
}

export interface FinancialTransactionItem {
  id: string;
  txnNo: string | null;
  type: TransactionTypeValue;
  txnDate: string;
  cashBankAccountId: string;
  cashBankAccountName: string;
  counterAccountId: string | null;
  counterAccountName: string | null;
  categoryId: string | null;
  categoryName: string | null;
  partyId: string | null;
  partyName: string | null;
  projectId: string | null;
  restrictedFundId: string | null;
  restrictedFundName: string | null;
  netAssetClass: NetAssetClassValue | null;
  amount: string;
  description: string;
  referenceNo: string | null;
  status: TransactionStatusValue;
  journalEntryId: string | null;
  journalEntryNo: string | null;
  createdBy: string;
  createdByName: string;
  postedAt: string | null;
  voidReason: string | null;
  version: number;
  attachments: TransactionAttachmentItem[];
  approvalRequests: ApprovalRequestItem[];
}

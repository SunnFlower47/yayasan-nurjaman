import type { NetAssetClassValue } from "./index";

export type RestrictionTypeValue = "PURPOSE" | "TIME" | "PURPOSE_AND_TIME";
export type RestrictedFundStatusValue =
  "ACTIVE" | "FULLY_RELEASED" | "EXPIRED" | "CLOSED";
export type ReleaseReasonValue = "PURPOSE_MET" | "TIME_EXPIRED" | "OTHER";
export type BudgetScopeValue = "ORGANIZATION" | "PROJECT";
export type BudgetStatusValue = "DRAFT" | "APPROVED" | "SUPERSEDED";

export interface RestrictedFundItem {
  id: string;
  code: string;
  name: string;
  purpose: string;
  donorPartyId: string | null;
  donorPartyName: string | null;
  restrictionType: RestrictionTypeValue;
  expiresOn: string | null;
  targetAmount: string | null;
  status: RestrictedFundStatusValue;
  notes: string | null;
  totalRevenue: string;
  totalExpense: string;
  totalReleased: string;
  unreleasedBalance: string;
  netLedgerBalance: string;
}

export interface RestrictionReleaseItem {
  id: string;
  restrictedFundId: string;
  fundCode: string;
  fundName: string;
  releaseDate: string;
  amount: string;
  reason: ReleaseReasonValue;
  journalEntryId: string;
  journalEntryNo: string | null;
  transactionId: string | null;
  notes: string | null;
  createdByName: string;
}

export interface InKindDonationItem {
  id: string;
  donationDate: string;
  donorPartyId: string | null;
  donorPartyName: string | null;
  description: string;
  quantity: string | null;
  unit: string | null;
  estimatedValue: string;
  valuationBasis: string | null;
  netAssetClass: NetAssetClassValue;
  restrictedFundId: string | null;
  restrictedFundName: string | null;
  isRecognized: boolean;
  journalEntryId: string | null;
  journalEntryNo: string | null;
  createdByName: string;
}

export interface BudgetLineComparisonItem {
  id: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  periodNo: number | null;
  budgetAmount: string;
  actualAmount: string;
  remainingAmount: string;
  notes: string | null;
}

export interface BudgetVersionItem {
  id: string;
  fiscalYearId: string;
  fiscalYearCode: string;
  scope: BudgetScopeValue;
  versionNo: number;
  name: string;
  status: BudgetStatusValue;
  approvedByName: string | null;
  approvedAt: string | null;
  notes: string | null;
  totalBudget: string;
  lines: BudgetLineComparisonItem[];
}

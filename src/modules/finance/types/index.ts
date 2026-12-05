export type PeriodStatusType = "OPEN" | "CLOSED";
export type PeriodLogActionType = "CLOSE" | "REOPEN";
export type AccountTypeValue =
  "ASSET" | "LIABILITY" | "NET_ASSET" | "REVENUE" | "EXPENSE";
export type NormalBalanceValue = "DEBIT" | "CREDIT";
export type CashFlowCategoryValue = "OPERATING" | "INVESTING" | "FINANCING";
export type ExpenseFunctionValue = "PROGRAM" | "GENERAL_ADMIN" | "FUNDRAISING";
export type NetAssetClassValue = "WITHOUT_RESTRICTION" | "WITH_RESTRICTION";
export type CashBankKindValue = "CASH" | "BANK";
export type JournalSourceValue =
  | "MANUAL"
  | "TRANSACTION"
  | "REVERSAL"
  | "CLOSING"
  | "OPENING"
  | "RELEASE"
  | "TAX_PAYMENT";
export type JournalStatusValue = "DRAFT" | "POSTED" | "VOID";

export interface CoaValidationStatus {
  validated: boolean;
  validatedAt: string | null;
  validatedBy: string | null;
  note: string;
}

export interface ChartOfAccountItem {
  id: string;
  code: string;
  name: string;
  type: AccountTypeValue;
  normalBalance: NormalBalanceValue;
  parentId: string | null;
  parentCode: string | null;
  isPostable: boolean;
  isCashBank: boolean;
  cashFlowCategory: CashFlowCategoryValue | null;
  expenseFunction: ExpenseFunctionValue | null;
  isSystem: boolean;
  isActive: boolean;
  notes: string | null;
  usedInJournals: boolean;
}

export interface CashBankAccountItem {
  id: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  name: string;
  kind: CashBankKindValue;
  bankName: string | null;
  accountNumberMask: string | null;
  holderName: string | null;
  isActive: boolean;
}

export interface AccountingPeriodItem {
  id: string;
  fiscalYearId: string;
  fiscalYearCode: string;
  periodNo: number;
  startDate: string;
  endDate: string;
  status: PeriodStatusType;
  closedAt: string | null;
}

export interface FiscalYearItem {
  id: string;
  code: string;
  startDate: string;
  endDate: string;
  status: PeriodStatusType;
  periods: AccountingPeriodItem[];
}

export interface PeriodLogItem {
  id: string;
  periodId: string;
  periodNo: number;
  fiscalYearCode: string;
  action: PeriodLogActionType;
  reason: string | null;
  performedByName: string;
  performedAt: string;
}

export interface JournalLineDto {
  id: string;
  lineNo: number;
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: AccountTypeValue;
  debit: string;
  credit: string;
  memo: string | null;
  netAssetClass: NetAssetClassValue | null;
  restrictedFundId: string | null;
  projectId: string | null;
  partyId: string | null;
}

export interface JournalEntrySummary {
  id: string;
  entryNo: string | null;
  entryDate: string;
  periodId: string;
  periodNo: number;
  fiscalYearCode: string;
  source: JournalSourceValue;
  description: string;
  status: JournalStatusValue;
  reversesEntryId: string | null;
  reversedByEntryNo: string | null;
  totalDebit: string;
  totalCredit: string;
  createdByName: string;
  postedAt: string | null;
  version: number;
}

export interface JournalEntryDetail extends JournalEntrySummary {
  lines: JournalLineDto[];
}

export interface LedgerMutationRow {
  lineId: string;
  entryId: string;
  entryNo: string | null;
  entryDate: string;
  description: string;
  memo: string | null;
  debit: string;
  credit: string;
  runningBalance: string;
  netAssetClass: NetAssetClassValue | null;
}

export interface TrialBalanceRow {
  accountId: string;
  code: string;
  name: string;
  type: AccountTypeValue;
  normalBalance: NormalBalanceValue;
  debitTotal: string;
  creditTotal: string;
  closingDebit: string;
  closingCredit: string;
}

export interface TrialBalanceReport {
  rows: TrialBalanceRow[];
  totalDebit: string;
  totalCredit: string;
  totalClosingDebit: string;
  totalClosingCredit: string;
  isBalanced: boolean;
}

export interface FinanceActorContext {
  actorUserId: string;
  actorUsername: string;
  ip?: string | undefined;
  userAgent?: string | undefined;
  requestId?: string | undefined;
}

export interface FinanceMutationResult<T = undefined> {
  success: boolean;
  data?: T | undefined;
  error?: string | undefined;
  requiresReauth?: boolean | undefined;
}

export * from "./transactions";
export * from "./funds-budgets";

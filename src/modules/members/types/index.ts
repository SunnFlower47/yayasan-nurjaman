export type MemberGender = "L" | "P";
export type MemberStatusType = "ACTIVE" | "INACTIVE" | "RESIGNED";
export type KtaStatusType = "NOT_ISSUED" | "IN_PROCESS" | "READY_PICKUP" | "ISSUED";
export type PositionCategoryType =
  "PEMBINA" | "PENGURUS" | "PENGAWAS" | "ANGGOTA" | "LAINNYA";

export interface MemberPositionItem {
  id: string;
  code: string;
  name: string;
  category: PositionCategoryType;
  sortOrder: number;
  showInStructure: boolean;
  isActive: boolean;
}

export interface MemberPositionHistoryItem {
  id: string;
  positionId: string;
  positionCode: string;
  positionName: string;
  positionCategory: PositionCategoryType;
  startDate: Date;
  endDate: Date | null;
  decreeRef: string | null;
  notes: string | null;
}

export interface MemberSummaryItem {
  id: string;
  memberNo: string;
  fullName: string;
  gender: MemberGender | null;
  maskedNik: string | null;
  hasNik: boolean;
  phone: string | null;
  email: string | null;
  status: MemberStatusType;
  ktaNo: string | null;
  ktaStatus: KtaStatusType;
  ktaIssuedOn: Date | null;
  photoAssetId: string | null;
  ktaPhotoAssetId: string | null;
  showPublic: boolean;
  joinedOn: Date;
  leftOn: Date | null;
  version: number;
  activePositions: string[];
}

export interface MemberDetailRecord extends MemberSummaryItem {
  birthPlace: string | null;
  birthDate: Date | null;
  address: string | null;
  notes: string | null;
  linkedUsername: string | null;
  createdAt: Date;
  updatedAt: Date;
  positionHistory: MemberPositionHistoryItem[];
}

export interface MemberListQuery {
  search?: string | undefined;
  status?: "ALL" | MemberStatusType | undefined;
  positionId?: string | undefined;
  ktaStatus?: "ALL" | KtaStatusType | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
}

export interface PaginatedMembersResult {
  items: MemberSummaryItem[];
  totalItems: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface MemberActorContext {
  actorUserId: string;
  actorUsername: string;
  ip?: string | undefined;
  userAgent?: string | undefined;
  requestId?: string | undefined;
}

export interface MemberMutationResult<T = undefined> {
  success: boolean;
  data?: T | undefined;
  error?: string | undefined;
  requiresReauth?: boolean | undefined;
}

export interface SanitizedImportIssue {
  rowNumber: number;
  field: string | null;
  message: string;
}

export interface ExecutedImportResult {
  batchId: string;
  totalRows: number;
  successRows: number;
  failedRows: number;
  errors: SanitizedImportIssue[];
}

export interface CsvImportPreviewRow {
  rowNumber: number;
  fullName: string;
  joinedOn: string;
  maskedNik: string | null;
  ktaNo: string | null;
  valid: boolean;
  errorMessage: string | null;
}

export interface CsvImportPreviewResult {
  fileName: string;
  totalRows: number;
  validCount: number;
  errorCount: number;
  previewRows: CsvImportPreviewRow[];
  errors: SanitizedImportIssue[];
}

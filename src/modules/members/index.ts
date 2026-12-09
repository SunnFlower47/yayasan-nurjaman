/**
 * src/modules/members/index.ts
 * Public API modul Manajemen Anggota, Jabatan, KTA, dan Impor/Ekspor (Fase 3).
 */

export type {
  MemberGender,
  MemberStatusType,
  KtaStatusType,
  PositionCategoryType,
  MemberPositionItem,
  MemberPositionHistoryItem,
  MemberSummaryItem,
  MemberDetailRecord,
  MemberListQuery,
  PaginatedMembersResult,
  MemberActorContext,
  MemberMutationResult,
} from "./types";

export {
  memberQuerySchema,
  createMemberSchema,
  updateMemberSchema,
  softDeleteMemberSchema,
  nikLookupSchema,
  revealNikSchema,
  addPositionHistorySchema,
  endPositionHistorySchema,
  upsertPositionSchema,
} from "./schemas/member-schemas";
export {
  memberAssetTargetSchema,
  uploadMemberAssetMetaSchema,
  removeMemberAssetSchema,
  updateMemberKtaSchema,
} from "./schemas/kta-schemas";
export {
  csvImportRowSchema,
  exportMembersQuerySchema,
} from "./schemas/import-export-schemas";
export {
  sanitizeCsvCell,
  buildCsvString,
  generateMemberImportTemplateCsv,
  parseCsvRecords,
  MAX_IMPORT_CSV_BYTES,
  MAX_IMPORT_CSV_ROWS,
} from "./lib/csv";

export {
  OptimisticMemberConcurrencyError,
  DuplicateNikError,
  OverlappingPositionError,
  MemberWriteRepository,
  allocateGaplessMemberNo,
} from "./repositories/member-write.repository";

export { memberService, MemberService } from "./services/member.service";
export { memberKtaService, MemberKtaService } from "./services/member-kta.service";
export { memberCsvService, MemberCsvService } from "./services/member-csv.service";
export { positionService, PositionService } from "./services/position.service";

export {
  createMemberAction,
  updateMemberAction,
  softDeleteMemberAction,
} from "./actions/member-mutations.action";
export {
  uploadMemberAssetAction,
  removeMemberAssetAction,
  updateMemberKtaAction,
} from "./actions/member-kta.action";
export {
  addPositionHistoryAction,
  endPositionHistoryAction,
  upsertPositionAction,
} from "./actions/member-positions.action";
export {
  searchMemberByNikAction,
  revealMemberNikAction,
} from "./actions/member-nik.action";
export { checkExportNikReauthAction } from "./actions/member-csv.action";

export { MemberTableView } from "./components/MemberTableView";
export { CreateMemberPageView } from "./components/CreateMemberPageView";
export { MemberDetailView } from "./components/MemberDetailView";
export { PositionsManagerView } from "./components/PositionsManagerView";
export { MemberImportView } from "./components/MemberImportView";
export { PrintMembersView } from "./components/PrintMembersView";

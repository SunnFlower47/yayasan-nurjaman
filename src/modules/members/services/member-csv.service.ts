import { decryptNik, maskNik } from "@/lib/crypto";
import { ValidationError } from "@/lib/errors";
import { writeAudit } from "@/modules/audit";
import { rateLimitService, securityEventRepository } from "@/modules/auth";
import { buildCsvString } from "../lib/csv";
import {
  parseAndCheckCsvHeaders,
  resolveConflictsAndBuildPreview,
  validateRawCsvRows,
} from "../lib/csv-analyzer";
import { formatIsoDateOnly } from "../lib/member-helpers";
import { memberImportRepository } from "../repositories/member-import.repository";
import { memberReadRepository } from "../repositories/member-read.repository";
import type {
  CsvImportPreviewResult,
  ExecutedImportResult,
  MemberActorContext,
  MemberListQuery,
} from "../types";

async function analyzeCsv(csvText: string) {
  const { headerRow, dataRows } = parseAndCheckCsvHeaders(csvText);
  const { candidates, blindIndexes, ktaNos } = validateRawCsvRows(headerRow, dataRows);
  const dbConflicts = await memberImportRepository.findExistingConflicts({
    blindIndexes: [...new Set(blindIndexes)],
    ktaNos: [...new Set(ktaNos)],
  });
  const resolved = resolveConflictsAndBuildPreview(candidates, dbConflicts);
  return { totalRows: dataRows.length, ...resolved };
}

export class MemberCsvService {
  private async enforceImportRateLimit(actor: MemberActorContext): Promise<void> {
    const quota = await rateLimitService.consumeActionQuota(
      `members:import:${actor.actorUserId}`,
      10,
      15 * 60 * 1000
    );
    if (!quota.allowed) {
      throw new ValidationError(
        "Terlalu banyak percobaan impor anggota. Silakan tunggu beberapa menit."
      );
    }
  }

  async previewMemberCsvImport(params: {
    csvText: string;
    fileName: string;
    actor: MemberActorContext;
  }): Promise<CsvImportPreviewResult> {
    await this.enforceImportRateLimit(params.actor);
    const analyzed = await analyzeCsv(params.csvText);
    return {
      fileName: params.fileName,
      totalRows: analyzed.totalRows,
      validCount: analyzed.validRows.length,
      errorCount: analyzed.errors.length,
      previewRows: analyzed.previewRows,
      errors: analyzed.errors,
    };
  }

  async confirmMemberCsvImport(params: {
    csvText: string;
    fileName: string;
    actor: MemberActorContext;
  }): Promise<ExecutedImportResult> {
    await this.enforceImportRateLimit(params.actor);
    const analyzed = await analyzeCsv(params.csvText);
    if (analyzed.validRows.length === 0) {
      throw new ValidationError("Tidak ada baris valid untuk diimpor.");
    }

    const result = await memberImportRepository.executeImportBatch({
      fileName: params.fileName,
      actorUserId: params.actor.actorUserId,
      totalRows: analyzed.totalRows,
      validRows: analyzed.validRows,
      initialErrors: analyzed.errors,
    });

    await writeAudit({
      actorUserId: params.actor.actorUserId,
      action: "members.import",
      entityType: "member_import_batches",
      entityId: result.batchId,
      after: {
        fileName: params.fileName,
        totalRows: result.totalRows,
        successRows: result.successRows,
        failedRows: result.failedRows,
      },
      ip: params.actor.ip,
      userAgent: params.actor.userAgent,
      requestId: params.actor.requestId,
    });

    return result;
  }

  async exportMembersDataset(params: {
    query: MemberListQuery;
    includeNik: boolean;
    formatLabel?: "csv" | "xlsx" | "pdf" | "docx" | undefined;
    actor: MemberActorContext;
  }): Promise<{ headers: string[]; rows: string[][] }> {
    const rows = await memberReadRepository.findAllForExport(params.query);
    const headers = [
      "member_no",
      "full_name",
      "gender",
      "birth_place",
      "birth_date",
      params.includeNik ? "nik" : "nik_masked",
      "address",
      "phone",
      "email",
      "status",
      "kta_no",
      "kta_status",
      "kta_issued_on",
      "joined_on",
      "left_on",
      "active_positions",
    ];

    const dataRows = rows.map((row) => {
      let nikCell = "";
      if (row.nikEnc) {
        const plainNik = decryptNik(row.nikEnc, row.id);
        nikCell = params.includeNik ? plainNik : (maskNik(plainNik) ?? "");
      }
      return [
        row.memberNo,
        row.fullName,
        row.gender ?? "",
        row.birthPlace ?? "",
        formatIsoDateOnly(row.birthDate),
        nikCell,
        row.address ?? "",
        row.phone ?? "",
        row.email ?? "",
        row.status,
        row.ktaNo ?? "",
        row.ktaStatus,
        formatIsoDateOnly(row.ktaIssuedOn),
        formatIsoDateOnly(row.joinedOn),
        formatIsoDateOnly(row.leftOn),
        row.positionHistory.map((h) => h.position.name).join("; "),
      ];
    });

    const formatTag = params.formatLabel ?? "csv";
    await Promise.all([
      writeAudit({
        actorUserId: params.actor.actorUserId,
        action: "members.export",
        entityType: "members",
        entityId: "members-export",
        after: {
          rowCount: rows.length,
          format: formatTag,
          includeNik: params.includeNik,
          statusFilter: params.query.status ?? "ALL",
          ktaFilter: params.query.ktaStatus ?? "ALL",
        },
        ip: params.actor.ip,
        userAgent: params.actor.userAgent,
        requestId: params.actor.requestId,
      }),
      securityEventRepository.record("DATA_EXPORTED", {
        userId: params.actor.actorUserId,
        ip: params.actor.ip,
        userAgent: params.actor.userAgent,
        details: {
          module: "members",
          format: formatTag,
          rowCount: rows.length,
          includeNik: params.includeNik,
        },
      }),
    ]);

    return { headers, rows: dataRows };
  }

  async exportMembersCsv(params: {
    query: MemberListQuery;
    includeNik: boolean;
    actor: MemberActorContext;
  }): Promise<string> {
    const dataset = await this.exportMembersDataset({
      ...params,
      formatLabel: "csv",
    });
    return buildCsvString(dataset.headers, dataset.rows);
  }
}

export const memberCsvService = new MemberCsvService();

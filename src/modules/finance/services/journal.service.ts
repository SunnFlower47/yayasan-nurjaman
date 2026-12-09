import { NotFoundError } from "@/lib/errors";
import { writeAudit } from "@/modules/audit";
import type { JournalStatus } from "@prisma/client";
import { journalReadRepository } from "../repositories/journal-read.repository";
import {
  journalRepository,
  type ManualJournalLinePayload,
} from "../repositories/journal.repository";
import { ledgerReportsRepository } from "../repositories/ledger-reports.repository";
import type {
  FinanceActorContext,
  JournalEntryDetail,
  JournalEntrySummary,
  LedgerMutationRow,
  TrialBalanceReport,
} from "../types";

export class JournalService {
  async listEntries(filter?: {
    periodId?: string | undefined;
    status?: "ALL" | JournalStatus | undefined;
    page?: number | undefined;
    pageSize?: number | undefined;
  }): Promise<{ items: JournalEntrySummary[]; totalItems: number }> {
    return journalReadRepository.listEntries(filter);
  }

  async getEntryDetail(entryId: string): Promise<JournalEntryDetail> {
    const detail = await journalReadRepository.getEntryDetail(entryId);
    if (!detail) throw new NotFoundError("Jurnal tidak ditemukan.");
    return detail;
  }

  async createManualDraft(
    params: {
      entryDate: string;
      description: string;
      lines: ManualJournalLinePayload[];
    },
    actor: FinanceActorContext
  ): Promise<{ id: string }> {
    const created = await journalRepository.createManualDraft({
      ...params,
      actorUserId: actor.actorUserId,
    });

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "journal.create",
      entityType: "journal_entries",
      entityId: created.id,
      after: {
        entryDate: params.entryDate,
        lineCount: params.lines.length,
        description: params.description,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return created;
  }

  async postEntry(
    entryId: string,
    version: number,
    actor: FinanceActorContext
  ): Promise<{ entryNo: string }> {
    const res = await journalRepository.postEntry({
      entryId,
      version,
      actorUserId: actor.actorUserId,
    });
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "journal.post",
      entityType: "journal_entries",
      entityId: entryId,
      after: { status: "POSTED", entryNo: res.entryNo },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return res;
  }

  async voidEntry(
    params: { entryId: string; version: number; reason: string },
    actor: FinanceActorContext
  ): Promise<{ reversalEntryId: string; reversalEntryNo: string }> {
    const res = await journalRepository.voidEntry({
      ...params,
      actorUserId: actor.actorUserId,
    });
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "journal.void",
      entityType: "journal_entries",
      entityId: params.entryId,
      after: {
        status: "VOID",
        reason: params.reason,
        reversalEntryId: res.reversalEntryId,
        reversalEntryNo: res.reversalEntryNo,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return res;
  }

  async getGeneralLedger(params: {
    accountId: string;
    startDate?: string | undefined;
    endDate?: string | undefined;
  }): Promise<LedgerMutationRow[]> {
    return ledgerReportsRepository.getGeneralLedger(params);
  }

  async getTrialBalance(asOfDate?: string): Promise<TrialBalanceReport> {
    return ledgerReportsRepository.getTrialBalance(asOfDate);
  }
}

export const journalService = new JournalService();

import { db } from "@/lib/db";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import type { JournalSource, NetAssetClass, Prisma, PrismaClient } from "@prisma/client";
import { parseIsoDateOnly } from "../lib/date-utils";
import type { NetAssetClassValue } from "../types";
import { allocateGaplessLedgerNo, runRepeatableReadTx } from "./ledger-sequence";

export interface PostedJournalLineInput {
  accountId: string;
  debit: bigint;
  credit: bigint;
  memo?: string | null;
  netAssetClass?: NetAssetClass | null;
  restrictedFundId?: string | null;
  projectId?: string | null;
  partyId?: string | null;
}

/** Membuat jurnal DRAFT beserta barisnya lalu menaikkan status menjadi POSTED secara aman terhadap trigger imutabilitas. */
export async function createPostedJournalWithLines(
  tx: Prisma.TransactionClient,
  input: {
    entryDate: Date;
    periodId: string;
    source: JournalSource;
    description: string;
    reversesEntryId?: string | null;
    actorUserId: string;
    lines: PostedJournalLineInput[];
  }
): Promise<{ id: string; entryNo: string }> {
  const entryNo = await allocateGaplessLedgerNo(
    tx,
    "JOURNAL",
    input.entryDate.getUTCFullYear()
  );
  const draft = await tx.journalEntry.create({
    data: {
      entryDate: input.entryDate,
      periodId: input.periodId,
      source: input.source,
      description: input.description,
      status: "DRAFT",
      reversesEntryId: input.reversesEntryId ?? null,
      createdBy: input.actorUserId,
      lines: {
        create: input.lines.map((l, idx) => ({
          lineNo: idx + 1,
          accountId: l.accountId,
          debit: l.debit,
          credit: l.credit,
          memo: l.memo ?? null,
          netAssetClass: l.netAssetClass ?? null,
          restrictedFundId: l.restrictedFundId ?? null,
          projectId: l.projectId ?? null,
          partyId: l.partyId ?? null,
        })),
      },
    },
    select: { id: true },
  });
  await tx.journalEntry.update({
    where: { id: draft.id },
    data: {
      status: "POSTED",
      entryNo,
      postedAt: new Date(),
      postedBy: input.actorUserId,
      version: { increment: 1 },
    },
  });
  return { id: draft.id, entryNo };
}

export interface ManualJournalLinePayload {
  accountId: string;
  debit: bigint;
  credit: bigint;
  memo: string | null;
  netAssetClass: NetAssetClassValue | null;
}

export class JournalRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async createManualDraft(params: {
    entryDate: string;
    description: string;
    lines: ManualJournalLinePayload[];
    actorUserId: string;
  }): Promise<{ id: string }> {
    const dateObj = parseIsoDateOnly(params.entryDate);
    return this.client.$transaction(async (tx) => {
      const period = await tx.accountingPeriod.findFirst({
        where: { startDate: { lte: dateObj }, endDate: { gte: dateObj } },
        include: { fiscalYear: { select: { status: true } } },
      });
      if (!period) {
        throw new ValidationError(
          `Tidak ada periode akuntansi yang mencakup tanggal ${params.entryDate}.`
        );
      }
      if (period.status !== "OPEN" || period.fiscalYear.status !== "OPEN") {
        throw new ValidationError(
          "Tidak dapat membuat draf jurnal pada periode akuntansi yang berstatus CLOSED."
        );
      }

      return tx.journalEntry.create({
        data: {
          entryDate: dateObj,
          periodId: period.id,
          source: "MANUAL",
          description: params.description,
          status: "DRAFT",
          createdBy: params.actorUserId,
          lines: {
            create: params.lines.map((l, idx) => ({
              lineNo: idx + 1,
              accountId: l.accountId,
              debit: l.debit,
              credit: l.credit,
              memo: l.memo,
              netAssetClass: l.netAssetClass,
            })),
          },
        },
        select: { id: true },
      });
    });
  }

  async postEntry(params: {
    entryId: string;
    version: number;
    actorUserId: string;
  }): Promise<{ entryNo: string }> {
    return runRepeatableReadTx(this.client, async (tx) => {
      const entry = await tx.journalEntry.findUnique({
        where: { id: params.entryId },
        include: {
          period: { select: { status: true, fiscalYear: { select: { status: true } } } },
        },
      });
      if (!entry) throw new NotFoundError("Jurnal tidak ditemukan.");
      if (entry.status !== "DRAFT") {
        throw new ConflictError("Hanya jurnal berstatus DRAFT yang dapat diposting.");
      }
      if (entry.version !== params.version) {
        throw new ConflictError(
          "Versi jurnal telah berubah oleh pengurus lain. Muat ulang halaman sebelum posting."
        );
      }
      if (entry.period.status !== "OPEN" || entry.period.fiscalYear.status !== "OPEN") {
        throw new ValidationError(
          "Posting jurnal ditolak karena periode berstatus CLOSED."
        );
      }

      const year = entry.entryDate.getUTCFullYear();
      const entryNo = await allocateGaplessLedgerNo(tx, "JOURNAL", year);
      const updated = await tx.journalEntry.updateMany({
        where: { id: entry.id, version: params.version, status: "DRAFT" },
        data: {
          status: "POSTED",
          entryNo,
          postedAt: new Date(),
          postedBy: params.actorUserId,
          version: { increment: 1 },
        },
      });
      if (updated.count === 0) {
        throw new ConflictError("Konflik konkurensi saat memposting jurnal.");
      }
      return { entryNo };
    });
  }

  async voidEntry(params: {
    entryId: string;
    version: number;
    reason: string;
    actorUserId: string;
  }): Promise<{ reversalEntryId: string; reversalEntryNo: string }> {
    return runRepeatableReadTx(this.client, async (tx) => {
      const entry = await tx.journalEntry.findUnique({
        where: { id: params.entryId },
        include: {
          lines: { orderBy: [{ lineNo: "asc" }] },
          period: { select: { status: true, fiscalYear: { select: { status: true } } } },
        },
      });
      if (!entry) throw new NotFoundError("Jurnal tidak ditemukan.");
      if (entry.status !== "POSTED") {
        throw new ConflictError("Hanya jurnal berstatus POSTED yang dapat di-void.");
      }
      if (entry.version !== params.version) {
        throw new ConflictError("Versi jurnal telah berubah. Muat ulang sebelum void.");
      }
      if (entry.period.status !== "OPEN" || entry.period.fiscalYear.status !== "OPEN") {
        throw new ValidationError("Periode jurnal asal sudah CLOSED; buka periode dulu.");
      }

      const rev = await createPostedJournalWithLines(tx, {
        entryDate: entry.entryDate,
        periodId: entry.periodId,
        source: "REVERSAL",
        description: `[VOID ${entry.entryNo ?? entry.id}] ${params.reason}`,
        reversesEntryId: entry.id,
        actorUserId: params.actorUserId,
        lines: entry.lines.map((l) => ({
          accountId: l.accountId,
          debit: l.credit,
          credit: l.debit,
          memo: l.memo ? `[Pembalik] ${l.memo}` : `[Pembalik ${entry.entryNo ?? ""}]`,
          netAssetClass: l.netAssetClass,
          restrictedFundId: l.restrictedFundId,
          projectId: l.projectId,
          partyId: l.partyId,
        })),
      });

      await tx.$executeRaw`SELECT set_config('app.allow_journal_void', 'true', true)`;
      const updated = await tx.journalEntry.updateMany({
        where: { id: entry.id, version: entry.version, status: "POSTED" },
        data: { status: "VOID", version: { increment: 1 } },
      });
      if (updated.count === 0) {
        throw new ConflictError("Jurnal telah di-void secara bersamaan.");
      }
      return { reversalEntryId: rev.id, reversalEntryNo: rev.entryNo };
    });
  }
}

export const journalRepository = new JournalRepository();

import { db } from "@/lib/db";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import type { PrismaClient, TransactionStatus } from "@prisma/client";
import type { CreateTransactionInput } from "../schemas/transaction-schemas";
import type { FinancialTransactionItem } from "../types";
import { approvalRepository } from "./approval.repository";
import { createPostedJournalWithLines } from "./journal.repository";
import { allocateGaplessLedgerNo, runRepeatableReadTx } from "./ledger-sequence";
import {
  buildReversalLinesFromEntry,
  buildTransactionJournalLines,
} from "./transaction-lines";
import {
  buildTxnWriteFields,
  mapTransaction,
  TXN_DETAIL_INCLUDE,
} from "./transaction-mapper";

export class TransactionRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async listTransactions(filters?: {
    status?: TransactionStatus;
    type?: "INCOME" | "EXPENSE" | "TRANSFER";
  }): Promise<FinancialTransactionItem[]> {
    const where = {
      ...(filters?.status ? { status: filters.status } : {}),
      ...(filters?.type ? { type: filters.type } : {}),
    };
    const rows = await this.client.financialTransaction.findMany({
      where,
      orderBy: [{ txnDate: "desc" }, { createdAt: "desc" }],
      take: 150,
      include: TXN_DETAIL_INCLUDE,
    });
    return rows.map((r) => mapTransaction(r));
  }

  async getTransactionById(id: string): Promise<FinancialTransactionItem | null> {
    const row = await this.client.financialTransaction.findUnique({
      where: { id },
      include: TXN_DETAIL_INCLUDE,
    });
    return row ? mapTransaction(row) : null;
  }

  async isTransactionAttachmentAsset(mediaAssetId: string): Promise<boolean> {
    const found = await this.client.transactionAttachment.findFirst({
      where: { mediaAssetId, mediaAsset: { visibility: "PRIVATE", deletedAt: null } },
      select: { id: true },
    });
    return Boolean(found);
  }

  async upsertDraft(
    input: CreateTransactionInput,
    actorUserId: string
  ): Promise<FinancialTransactionItem> {
    const data = buildTxnWriteFields(input, actorUserId);
    if (!input.id) {
      const created = await this.client.financialTransaction.create({
        data,
        include: TXN_DETAIL_INCLUDE,
      });
      return mapTransaction(created);
    }

    const existing = await this.client.financialTransaction.findUnique({
      where: { id: input.id },
      select: { status: true, version: true },
    });
    if (!existing) throw new NotFoundError("Transaksi tidak ditemukan.");
    if (existing.status !== "DRAFT" && existing.status !== "REJECTED") {
      throw new ConflictError("Hanya transaksi DRAFT atau REJECTED yang dapat diubah.");
    }
    const { createdBy: _omit, ...updatable } = data;
    void _omit;
    const updated = await this.client.financialTransaction.updateMany({
      where: { id: input.id, version: input.version ?? existing.version },
      data: { ...updatable, status: "DRAFT", version: { increment: 1 } },
    });
    if (updated.count === 0) throw new ConflictError("Konflik versi transaksi.");
    const fresh = await this.client.financialTransaction.findUniqueOrThrow({
      where: { id: input.id },
      include: TXN_DETAIL_INCLUDE,
    });
    return mapTransaction(fresh);
  }

  async attachMedia(params: {
    transactionId: string;
    mediaAssetId: string;
    description?: string | null;
  }): Promise<void> {
    await this.client.transactionAttachment.create({
      data: {
        transactionId: params.transactionId,
        mediaAssetId: params.mediaAssetId,
        description: params.description ?? null,
      },
    });
  }

  async detachMedia(params: {
    transactionId: string;
    mediaAssetId: string;
  }): Promise<void> {
    await this.client.transactionAttachment.deleteMany({
      where: { transactionId: params.transactionId, mediaAssetId: params.mediaAssetId },
    });
  }

  async submitOrPost(params: {
    transactionId: string;
    version: number;
    actorUserId: string;
  }): Promise<
    | { outcome: "PENDING_APPROVAL"; requestId: string }
    | { outcome: "POSTED"; txnNo: string; journalEntryId: string; journalEntryNo: string }
  > {
    return runRepeatableReadTx(this.client, async (tx) => {
      await tx.$queryRaw`SELECT id FROM "financial_transactions" WHERE id = ${params.transactionId}::uuid FOR UPDATE`;
      const txn = await tx.financialTransaction.findUnique({
        where: { id: params.transactionId },
        include: TXN_DETAIL_INCLUDE,
      });
      if (!txn) throw new NotFoundError("Transaksi tidak ditemukan.");
      if (txn.version !== params.version) {
        throw new ConflictError("Versi transaksi berubah. Muat ulang halaman.");
      }
      if (txn.status !== "DRAFT" && txn.status !== "APPROVED") {
        throw new ConflictError(
          `Transaksi berstatus ${txn.status} tidak dapat diproses.`
        );
      }
      if (txn.status === "DRAFT") {
        const policy = await approvalRepository.findMatchingPolicyTx(
          tx,
          txn.type,
          txn.amount
        );
        if (policy) {
          const req = await tx.approvalRequest.create({
            data: {
              transactionId: txn.id,
              policyId: policy.id,
              requestedBy: params.actorUserId,
              status: "PENDING",
            },
            select: { id: true },
          });
          await tx.financialTransaction.update({
            where: { id: txn.id },
            data: { status: "PENDING_APPROVAL", version: { increment: 1 } },
          });
          return { outcome: "PENDING_APPROVAL", requestId: req.id };
        }
      }

      const period = await tx.accountingPeriod.findFirst({
        where: { startDate: { lte: txn.txnDate }, endDate: { gte: txn.txnDate } },
        include: { fiscalYear: { select: { status: true } } },
      });
      if (!period || period.status !== "OPEN" || period.fiscalYear.status !== "OPEN") {
        throw new ValidationError(
          "Periode akuntansi untuk tanggal transaksi sudah CLOSED."
        );
      }

      const txnNo = await allocateGaplessLedgerNo(
        tx,
        "TRANSACTION",
        txn.txnDate.getUTCFullYear()
      );
      const journal = await createPostedJournalWithLines(tx, {
        entryDate: txn.txnDate,
        periodId: period.id,
        source: "TRANSACTION",
        description: `[${txnNo}] ${txn.description}`,
        actorUserId: params.actorUserId,
        lines: buildTransactionJournalLines(txn),
      });

      await tx.financialTransaction.update({
        where: { id: txn.id },
        data: {
          status: "POSTED",
          txnNo,
          journalEntryId: journal.id,
          postedAt: new Date(),
          postedBy: params.actorUserId,
          version: { increment: 1 },
        },
      });
      return {
        outcome: "POSTED",
        txnNo,
        journalEntryId: journal.id,
        journalEntryNo: journal.entryNo,
      };
    });
  }

  async voidTransaction(params: {
    transactionId: string;
    version: number;
    reason: string;
    actorUserId: string;
  }): Promise<{ reversalEntryNo: string }> {
    return runRepeatableReadTx(this.client, async (tx) => {
      await tx.$queryRaw`SELECT id FROM "financial_transactions" WHERE id = ${params.transactionId}::uuid FOR UPDATE`;
      const txn = await tx.financialTransaction.findUnique({
        where: { id: params.transactionId },
        include: {
          journalEntry: {
            include: {
              lines: { orderBy: [{ lineNo: "asc" }] },
              period: {
                select: { status: true, fiscalYear: { select: { status: true } } },
              },
            },
          },
        },
      });
      if (!txn) throw new NotFoundError("Transaksi tidak ditemukan.");
      if (txn.status !== "POSTED" || !txn.journalEntry) {
        throw new ConflictError("Hanya transaksi berstatus POSTED yang dapat di-void.");
      }
      if (txn.version !== params.version) {
        throw new ConflictError("Versi transaksi berubah. Muat ulang sebelum void.");
      }
      if (
        txn.journalEntry.period.status !== "OPEN" ||
        txn.journalEntry.period.fiscalYear.status !== "OPEN"
      ) {
        throw new ValidationError("Periode akuntansi transaksi sudah CLOSED; buka dulu.");
      }

      const rev = await createPostedJournalWithLines(tx, {
        entryDate: txn.journalEntry.entryDate,
        periodId: txn.journalEntry.periodId,
        source: "REVERSAL",
        description: `[VOID ${txn.txnNo ?? txn.id}] ${params.reason}`,
        reversesEntryId: txn.journalEntry.id,
        actorUserId: params.actorUserId,
        lines: buildReversalLinesFromEntry(txn.journalEntry.lines, txn.txnNo ?? txn.id),
      });

      await tx.$executeRaw`SELECT set_config('app.allow_journal_void', 'true', true)`;
      await tx.journalEntry.update({
        where: { id: txn.journalEntry.id },
        data: { status: "VOID", version: { increment: 1 } },
      });
      await tx.financialTransaction.update({
        where: { id: txn.id },
        data: { status: "VOID", voidReason: params.reason, version: { increment: 1 } },
      });
      return { reversalEntryNo: rev.entryNo };
    });
  }
}

export const transactionRepository = new TransactionRepository();

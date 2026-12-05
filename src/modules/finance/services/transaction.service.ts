import { writeAudit } from "@/modules/audit";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { mediaService } from "@/modules/media";
import type { TransactionStatus } from "@prisma/client";
import {
  transactionRepository,
  TransactionRepository,
} from "../repositories/transaction.repository";
import {
  createTransactionSchema,
  voidTransactionSchema,
} from "../schemas/transaction-schemas";
import type { FinanceActorContext, FinancialTransactionItem } from "../types";

export class TransactionService {
  constructor(private readonly repo: TransactionRepository = transactionRepository) {}

  listTransactions(filters?: {
    status?: TransactionStatus;
    type?: "INCOME" | "EXPENSE" | "TRANSFER";
  }): Promise<FinancialTransactionItem[]> {
    return this.repo.listTransactions(filters);
  }

  getTransactionById(id: string): Promise<FinancialTransactionItem | null> {
    return this.repo.getTransactionById(id);
  }

  isTransactionAttachmentAsset(mediaAssetId: string): Promise<boolean> {
    return this.repo.isTransactionAttachmentAsset(mediaAssetId);
  }

  async saveDraft(
    raw: unknown,
    actor: FinanceActorContext
  ): Promise<FinancialTransactionItem> {
    const parsed = createTransactionSchema.parse(raw);
    const saved = await this.repo.upsertDraft(parsed, actor.actorUserId);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: parsed.id ? "finance.transaction.update" : "finance.transaction.create",
      entityType: "financial_transactions",
      entityId: saved.id,
      after: {
        type: saved.type,
        txnDate: saved.txnDate,
        amount: saved.amount,
        status: saved.status,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return saved;
  }

  async attachReceiptFile(params: {
    transactionId: string;
    fileBuffer: Buffer;
    originalName: string;
    declaredMime: string;
    description?: string | null;
    actor: FinanceActorContext;
  }): Promise<{ mediaAssetId: string }> {
    const txn = await this.repo.getTransactionById(params.transactionId);
    if (!txn) throw new NotFoundError("Transaksi tidak ditemukan.");
    if (txn.status === "POSTED" || txn.status === "VOID") {
      throw new ConflictError(
        "Transaksi sudah POSTED/VOID sehingga lampiran tidak dapat ditambahkan."
      );
    }

    await mediaService.enforceUploadRateLimit(params.actor.actorUserId, params.actor.ip);
    const asset = await mediaService.uploadMedia({
      fileBuffer: params.fileBuffer,
      originalName: params.originalName,
      declaredMime: params.declaredMime,
      visibility: "PRIVATE",
      uploadedBy: params.actor.actorUserId,
      altText: params.description ?? `Lampiran bukti transaksi`,
      ip: params.actor.ip,
      userAgent: params.actor.userAgent,
      requestId: params.actor.requestId,
    });
    await this.repo.attachMedia({
      transactionId: params.transactionId,
      mediaAssetId: asset.id,
      description: params.description ?? null,
    });
    await writeAudit({
      actorUserId: params.actor.actorUserId,
      action: "finance.transaction.attach",
      entityType: "financial_transactions",
      entityId: params.transactionId,
      after: { mediaAssetId: asset.id, originalName: asset.originalName },
      ip: params.actor.ip,
      userAgent: params.actor.userAgent,
      requestId: params.actor.requestId,
    });
    return { mediaAssetId: asset.id };
  }

  async removeReceiptAttachment(
    transactionId: string,
    mediaAssetId: string,
    actor: FinanceActorContext
  ): Promise<void> {
    await this.repo.detachMedia({ transactionId, mediaAssetId });
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "finance.transaction.detach",
      entityType: "financial_transactions",
      entityId: transactionId,
      after: { mediaAssetId },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
  }

  async submitOrPost(transactionId: string, version: number, actor: FinanceActorContext) {
    const res = await this.repo.submitOrPost({
      transactionId,
      version,
      actorUserId: actor.actorUserId,
    });
    await writeAudit({
      actorUserId: actor.actorUserId,
      action:
        res.outcome === "POSTED"
          ? "finance.transaction.post"
          : "finance.transaction.submit_approval",
      entityType: "financial_transactions",
      entityId: transactionId,
      after: res,
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return res;
  }

  async voidTransaction(raw: unknown, actor: FinanceActorContext) {
    const parsed = voidTransactionSchema.parse(raw);
    const res = await this.repo.voidTransaction({
      transactionId: parsed.transactionId,
      version: parsed.version,
      reason: parsed.reason,
      actorUserId: actor.actorUserId,
    });
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "finance.transaction.void",
      entityType: "financial_transactions",
      entityId: parsed.transactionId,
      after: { voidReason: parsed.reason, reversalEntryNo: res.reversalEntryNo },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return res;
  }
}

export const transactionService = new TransactionService();

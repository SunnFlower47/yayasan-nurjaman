import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { encryptColumn } from "@/lib/crypto";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import type { PrismaClient } from "@prisma/client";
import type {
  CashBankAccountItem,
  ChartOfAccountItem,
  CoaValidationStatus,
} from "../types";
import type { UpsertCashBankInput, UpsertCoaInput } from "../schemas/ledger-schemas";

function maskAccountNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.length <= 4) return "*".repeat(trimmed.length);
  return `${"*".repeat(trimmed.length - 4)}${trimmed.slice(-4)}`;
}

function buildCoaData(parsed: UpsertCoaInput) {
  return {
    code: parsed.code,
    name: parsed.name,
    type: parsed.type,
    normalBalance: parsed.normalBalance,
    parentId: parsed.parentId ?? null,
    isPostable: parsed.isPostable,
    isCashBank: parsed.isCashBank,
    cashFlowCategory: parsed.cashFlowCategory ?? null,
    expenseFunction: parsed.expenseFunction ?? null,
    isActive: parsed.isActive,
    notes: parsed.notes ?? null,
  };
}

export class CoaRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async getCoaValidationStatus(): Promise<CoaValidationStatus> {
    const setting = await this.client.appSetting.findUnique({
      where: { key: "coa_validated" },
    });
    const val = (setting?.value ?? {}) as Record<string, unknown>;
    return {
      validated: val["validated"] === true,
      validatedAt: typeof val["validatedAt"] === "string" ? val["validatedAt"] : null,
      validatedBy: typeof val["validatedBy"] === "string" ? val["validatedBy"] : null,
      note:
        typeof val["note"] === "string"
          ? val["note"]
          : "Bagan akun contoh, belum divalidasi akuntan",
    };
  }

  async setCoaValidated(params: {
    validated: boolean;
    actorUserId: string;
    actorUsername: string;
  }): Promise<CoaValidationStatus> {
    const nowIso = new Date().toISOString();
    const payload: CoaValidationStatus = {
      validated: params.validated,
      validatedAt: params.validated ? nowIso : null,
      validatedBy: params.validated ? params.actorUsername : null,
      note: params.validated
        ? `Bagan akun divalidasi oleh ${params.actorUsername}`
        : "Bagan akun contoh, belum divalidasi akuntan",
    };

    await this.client.appSetting.upsert({
      where: { key: "coa_validated" },
      update: { value: { ...payload }, updatedBy: params.actorUserId },
      create: {
        key: "coa_validated",
        value: { ...payload },
        description: "Status validasi bagan akun (COA) oleh akuntan yayasan",
        updatedBy: params.actorUserId,
      },
    });
    return payload;
  }

  async listAccounts(): Promise<ChartOfAccountItem[]> {
    const rows = await this.client.chartOfAccount.findMany({
      orderBy: [{ code: "asc" }],
      include: {
        parent: { select: { code: true } },
        _count: { select: { journalLines: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      type: r.type,
      normalBalance: r.normalBalance,
      parentId: r.parentId,
      parentCode: r.parent?.code ?? null,
      isPostable: r.isPostable,
      isCashBank: r.isCashBank,
      cashFlowCategory: r.cashFlowCategory,
      expenseFunction: r.expenseFunction,
      isSystem: r.isSystem,
      isActive: r.isActive,
      notes: r.notes,
      usedInJournals: r._count.journalLines > 0,
    }));
  }

  private async validateParent(parentId: string | null | undefined, selfId?: string) {
    if (!parentId) return;
    if (selfId && selfId === parentId) {
      throw new ValidationError(
        "Akun tidak boleh menunjuk dirinya sendiri sebagai induk."
      );
    }
    const parent = await this.client.chartOfAccount.findUnique({
      where: { id: parentId },
      select: { isPostable: true },
    });
    if (!parent) throw new NotFoundError("Akun induk tidak ditemukan.");
    if (parent.isPostable) {
      throw new ValidationError("Akun induk harus berstatus non-postable (header).");
    }
  }

  async upsertAccount(input: UpsertCoaInput): Promise<{ id: string }> {
    await this.validateParent(input.parentId, input.id);
    if (input.id) {
      const existing = await this.client.chartOfAccount.findUnique({
        where: { id: input.id },
        include: { _count: { select: { journalLines: true } } },
      });
      if (!existing) throw new NotFoundError("Akun COA tidak ditemukan.");
      const isLocked = existing._count.journalLines > 0;
      if (isLocked && (existing.code !== input.code || existing.type !== input.type)) {
        throw new ConflictError(
          "Kode dan tipe akun terkunci karena akun sudah dipakai dalam transaksi jurnal."
        );
      }
      await this.client.chartOfAccount.update({
        where: { id: input.id },
        data: buildCoaData(input),
      });
      return { id: input.id };
    }

    const dup = await this.client.chartOfAccount.findUnique({
      where: { code: input.code },
      select: { id: true },
    });
    if (dup) throw new ConflictError(`Kode akun "${input.code}" sudah terdaftar.`);
    return this.client.chartOfAccount.create({
      data: buildCoaData(input),
      select: { id: true },
    });
  }

  async listCashBankAccounts(): Promise<CashBankAccountItem[]> {
    const rows = await this.client.cashBankAccount.findMany({
      orderBy: [{ kind: "asc" }, { name: "asc" }],
      include: { account: { select: { code: true, name: true } } },
    });
    return rows.map((r) => ({
      id: r.id,
      accountId: r.accountId,
      accountCode: r.account.code,
      accountName: r.account.name,
      name: r.name,
      kind: r.kind,
      bankName: r.bankName,
      accountNumberMask: r.accountNumberMask,
      holderName: r.holderName,
      isActive: r.isActive,
    }));
  }

  private buildEncryptedFields(rowId: string, rawNumber: string | null | undefined) {
    const cleanNum = rawNumber?.trim();
    if (!cleanNum) return {};
    const cipher = encryptColumn(cleanNum, {
      table: "cash_bank_accounts",
      column: "account_number_enc",
      rowId,
    });
    return {
      accountNumberEnc: Uint8Array.from(cipher),
      accountNumberMask: maskAccountNumber(cleanNum),
    };
  }

  async upsertCashBankAccount(input: UpsertCashBankInput): Promise<{ id: string }> {
    const coa = await this.client.chartOfAccount.findUnique({
      where: { id: input.accountId },
      select: { isPostable: true, isCashBank: true },
    });
    if (!coa) throw new NotFoundError("Akun COA referensi kas/bank tidak ditemukan.");
    if (!coa.isPostable || !coa.isCashBank) {
      throw new ValidationError(
        "Akun kas/bank wajib bertipe postable dan memiliki penanda Kas/Bank aktif."
      );
    }

    const rowId = input.id ?? randomUUID();
    const baseData = {
      accountId: input.accountId,
      name: input.name,
      kind: input.kind,
      bankName: input.bankName ?? null,
      holderName: input.holderName ?? null,
      isActive: input.isActive,
      ...this.buildEncryptedFields(rowId, input.accountNumber),
    };

    if (input.id) {
      await this.client.cashBankAccount.update({
        where: { id: input.id },
        data: baseData,
      });
      return { id: input.id };
    }

    const dup = await this.client.cashBankAccount.findUnique({
      where: { accountId: input.accountId },
      select: { id: true },
    });
    if (dup) {
      throw new ConflictError(
        "Akun COA tersebut sudah terhubung ke rekening kas/bank lain."
      );
    }
    return this.client.cashBankAccount.create({
      data: { id: rowId, ...baseData },
      select: { id: true },
    });
  }
}

export const coaRepository = new CoaRepository();

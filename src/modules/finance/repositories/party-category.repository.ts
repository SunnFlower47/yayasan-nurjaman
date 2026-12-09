import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { encryptColumn } from "@/lib/crypto";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import type { PrismaClient } from "@prisma/client";
import type {
  UpsertPartyInput,
  UpsertCategoryInput,
} from "../schemas/transaction-schemas";
import type { PartyItem, TransactionCategoryItem } from "../types";

function maskTaxId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const clean = raw.trim();
  if (clean.length === 0) return null;
  if (clean.length <= 4) return "*".repeat(clean.length);
  return `${"*".repeat(clean.length - 4)}${clean.slice(-4)}`;
}

function mapPartyRow(p: {
  id: string;
  name: string;
  isDonor: boolean;
  isVendor: boolean;
  isBeneficiary: boolean;
  taxIdMask: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
}): PartyItem {
  return {
    id: p.id,
    name: p.name,
    isDonor: p.isDonor,
    isVendor: p.isVendor,
    isBeneficiary: p.isBeneficiary,
    taxIdMask: p.taxIdMask,
    address: p.address,
    phone: p.phone,
    email: p.email,
    notes: p.notes,
  };
}

function buildPartyWriteData(rowId: string, input: UpsertPartyInput) {
  const cleanTax = input.taxId?.trim();
  return {
    name: input.name,
    isDonor: input.isDonor,
    isVendor: input.isVendor,
    isBeneficiary: input.isBeneficiary,
    address: input.address ?? null,
    phone: input.phone ?? null,
    email: input.email || null,
    notes: input.notes ?? null,
    ...(cleanTax
      ? {
          taxIdEnc: Uint8Array.from(
            encryptColumn(cleanTax, { table: "parties", column: "tax_id_enc", rowId })
          ),
          taxIdMask: maskTaxId(cleanTax),
        }
      : {}),
  };
}

export class PartyCategoryRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async listParties(): Promise<PartyItem[]> {
    const rows = await this.client.party.findMany({
      where: { deletedAt: null },
      orderBy: [{ name: "asc" }],
    });
    return rows.map(mapPartyRow);
  }

  async upsertParty(input: UpsertPartyInput): Promise<PartyItem> {
    const rowId = input.id ?? randomUUID();
    const data = buildPartyWriteData(rowId, input);
    const row = input.id
      ? await this.client.party.update({ where: { id: input.id }, data })
      : await this.client.party.create({ data: { id: rowId, ...data } });
    return mapPartyRow(row);
  }

  async softDeleteParty(id: string): Promise<void> {
    const existing = await this.client.party.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError("Data pihak tidak ditemukan.");
    await this.client.party.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async listCategories(onlyActive = false): Promise<TransactionCategoryItem[]> {
    const rows = await this.client.transactionCategory.findMany({
      where: onlyActive ? { isActive: true } : {},
      include: { account: { select: { code: true, name: true } } },
      orderBy: [{ type: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    });
    return rows.map((c) => ({
      id: c.id,
      type: c.type,
      name: c.name,
      accountId: c.accountId,
      accountCode: c.account.code,
      accountName: c.account.name,
      defaultNetAssetClass: c.defaultNetAssetClass,
      sortOrder: c.sortOrder,
      isActive: c.isActive,
    }));
  }

  async upsertCategory(input: UpsertCategoryInput): Promise<TransactionCategoryItem> {
    const acc = await this.client.chartOfAccount.findUnique({
      where: { id: input.accountId },
      select: { id: true, isPostable: true, isActive: true, type: true },
    });
    if (!acc || !acc.isPostable || !acc.isActive) {
      throw new ValidationError("Akun COA tujuan wajib aktif dan bertipe postable.");
    }
    const expectedCoaType = input.type === "INCOME" ? "REVENUE" : "EXPENSE";
    if (acc.type !== expectedCoaType) {
      throw new ValidationError(
        `Kategori ${input.type} wajib dipetakan ke akun COA bertipe ${expectedCoaType}.`
      );
    }

    const dup = await this.client.transactionCategory.findFirst({
      where: {
        type: input.type,
        name: input.name,
        ...(input.id ? { id: { not: input.id } } : {}),
      },
      select: { id: true },
    });
    if (dup) throw new ConflictError(`Kategori '${input.name}' sudah terdaftar.`);

    const data = {
      type: input.type,
      name: input.name,
      accountId: input.accountId,
      defaultNetAssetClass: input.defaultNetAssetClass ?? null,
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    };
    const row = input.id
      ? await this.client.transactionCategory.update({
          where: { id: input.id },
          data,
          include: { account: { select: { code: true, name: true } } },
        })
      : await this.client.transactionCategory.create({
          data,
          include: { account: { select: { code: true, name: true } } },
        });
    return {
      id: row.id,
      type: row.type,
      name: row.name,
      accountId: row.accountId,
      accountCode: row.account.code,
      accountName: row.account.name,
      defaultNetAssetClass: row.defaultNetAssetClass,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
    };
  }
}

export const partyCategoryRepository = new PartyCategoryRepository();

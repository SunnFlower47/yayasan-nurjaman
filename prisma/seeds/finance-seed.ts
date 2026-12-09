import type {
  AccountType,
  CashBankKind,
  CashFlowCategory,
  ExpenseFunction,
  NormalBalance,
  PrismaClient,
} from "@prisma/client";

interface SeedCoaDef {
  code: string;
  name: string;
  type: AccountType;
  normalBalance: NormalBalance;
  parentCode?: string;
  isPostable: boolean;
  isCashBank?: boolean;
  cashFlowCategory?: CashFlowCategory;
  expenseFunction?: ExpenseFunction;
  isSystem?: boolean;
  notes?: string;
}

const DRAFT_COA_ITEMS: readonly SeedCoaDef[] = [
  {
    code: "1-0000",
    name: "ASET",
    type: "ASSET",
    normalBalance: "DEBIT",
    isPostable: false,
  },
  {
    code: "1-1000",
    name: "Aset Lancar",
    type: "ASSET",
    normalBalance: "DEBIT",
    parentCode: "1-0000",
    isPostable: false,
  },
  {
    code: "1-1100",
    name: "Kas Operasional Tunai",
    type: "ASSET",
    normalBalance: "DEBIT",
    parentCode: "1-1000",
    isPostable: true,
    isCashBank: true,
    cashFlowCategory: "OPERATING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "1-1200",
    name: "Bank Operasional Yayasan",
    type: "ASSET",
    normalBalance: "DEBIT",
    parentCode: "1-1000",
    isPostable: true,
    isCashBank: true,
    cashFlowCategory: "OPERATING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "1-1300",
    name: "Bank Dana Terikat Pembangunan",
    type: "ASSET",
    normalBalance: "DEBIT",
    parentCode: "1-1000",
    isPostable: true,
    isCashBank: true,
    cashFlowCategory: "INVESTING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "1-1400",
    name: "Persediaan Barang Donasi / Non-Kas",
    type: "ASSET",
    normalBalance: "DEBIT",
    parentCode: "1-1000",
    isPostable: true,
    cashFlowCategory: "OPERATING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "1-2000",
    name: "Aset Tetap",
    type: "ASSET",
    normalBalance: "DEBIT",
    parentCode: "1-0000",
    isPostable: false,
  },
  {
    code: "1-2100",
    name: "Aset Dalam Penyelesaian / Bangunan Yayasan",
    type: "ASSET",
    normalBalance: "DEBIT",
    parentCode: "1-2000",
    isPostable: true,
    cashFlowCategory: "INVESTING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "1-2200",
    name: "Peralatan & Inventaris Program",
    type: "ASSET",
    normalBalance: "DEBIT",
    parentCode: "1-2000",
    isPostable: true,
    cashFlowCategory: "INVESTING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "2-0000",
    name: "LIABILITAS",
    type: "LIABILITY",
    normalBalance: "CREDIT",
    isPostable: false,
  },
  {
    code: "2-1100",
    name: "Utang Usaha / Rekanan",
    type: "LIABILITY",
    normalBalance: "CREDIT",
    parentCode: "2-0000",
    isPostable: true,
    cashFlowCategory: "OPERATING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "2-1200",
    name: "Utang Pajak",
    type: "LIABILITY",
    normalBalance: "CREDIT",
    parentCode: "2-0000",
    isPostable: true,
    isSystem: true,
    cashFlowCategory: "OPERATING",
    notes: "Disiapkan untuk pemotongan pajak Fase 6 — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "3-0000",
    name: "ASET NETO",
    type: "NET_ASSET",
    normalBalance: "CREDIT",
    isPostable: false,
  },
  {
    code: "3-1000",
    name: "Aset Neto Tanpa Pembatasan",
    type: "NET_ASSET",
    normalBalance: "CREDIT",
    parentCode: "3-0000",
    isPostable: true,
    isSystem: true,
    cashFlowCategory: "FINANCING",
    notes: "ISAK 35 — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "3-2000",
    name: "Aset Neto Dengan Pembatasan",
    type: "NET_ASSET",
    normalBalance: "CREDIT",
    parentCode: "3-0000",
    isPostable: true,
    isSystem: true,
    cashFlowCategory: "FINANCING",
    notes: "ISAK 35 — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "3-9000",
    name: "Ikhtisar Surplus / Defisit Tahun Berjalan",
    type: "NET_ASSET",
    normalBalance: "CREDIT",
    parentCode: "3-0000",
    isPostable: true,
    isSystem: true,
    cashFlowCategory: "OPERATING",
    notes: "Akun penutup tahunan — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "4-0000",
    name: "PENDAPATAN",
    type: "REVENUE",
    normalBalance: "CREDIT",
    isPostable: false,
  },
  {
    code: "4-1100",
    name: "Pendapatan Donasi Tanpa Pembatasan",
    type: "REVENUE",
    normalBalance: "CREDIT",
    parentCode: "4-0000",
    isPostable: true,
    cashFlowCategory: "OPERATING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "4-1200",
    name: "Pendapatan Donasi Dengan Pembatasan",
    type: "REVENUE",
    normalBalance: "CREDIT",
    parentCode: "4-0000",
    isPostable: true,
    cashFlowCategory: "OPERATING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "4-1300",
    name: "Pendapatan Donasi Non-Kas",
    type: "REVENUE",
    normalBalance: "CREDIT",
    parentCode: "4-0000",
    isPostable: true,
    cashFlowCategory: "OPERATING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "4-2100",
    name: "Pelepasan Pembatasan — Reklasifikasi ke Bebas",
    type: "REVENUE",
    normalBalance: "CREDIT",
    parentCode: "4-0000",
    isPostable: true,
    isSystem: true,
    cashFlowCategory: "OPERATING",
    notes: "Reklasifikasi pelepasan dana terikat ISAK 35 — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "5-0000",
    name: "BEBAN",
    type: "EXPENSE",
    normalBalance: "DEBIT",
    isPostable: false,
  },
  {
    code: "5-1100",
    name: "Beban Program Sosial & Santunan",
    type: "EXPENSE",
    normalBalance: "DEBIT",
    parentCode: "5-0000",
    isPostable: true,
    expenseFunction: "PROGRAM",
    cashFlowCategory: "OPERATING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "5-1200",
    name: "Beban Pembangunan & Sarana Program",
    type: "EXPENSE",
    normalBalance: "DEBIT",
    parentCode: "5-0000",
    isPostable: true,
    expenseFunction: "PROGRAM",
    cashFlowCategory: "OPERATING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "5-1300",
    name: "Beban Penyaluran Donasi Non-Kas",
    type: "EXPENSE",
    normalBalance: "DEBIT",
    parentCode: "5-0000",
    isPostable: true,
    expenseFunction: "PROGRAM",
    cashFlowCategory: "OPERATING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "5-2100",
    name: "Beban Honorarium & Jasa Narasumber",
    type: "EXPENSE",
    normalBalance: "DEBIT",
    parentCode: "5-0000",
    isPostable: true,
    expenseFunction: "PROGRAM",
    cashFlowCategory: "OPERATING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "5-3100",
    name: "Beban Administrasi & Umum",
    type: "EXPENSE",
    normalBalance: "DEBIT",
    parentCode: "5-0000",
    isPostable: true,
    expenseFunction: "GENERAL_ADMIN",
    cashFlowCategory: "OPERATING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "5-4100",
    name: "Beban Penggalangan Dana",
    type: "EXPENSE",
    normalBalance: "DEBIT",
    parentCode: "5-0000",
    isPostable: true,
    expenseFunction: "FUNDRAISING",
    cashFlowCategory: "OPERATING",
    notes: "DRAFT — PERLU VERIFIKASI AKUNTAN",
  },
  {
    code: "5-9100",
    name: "Pelepasan Pembatasan — Reklasifikasi dari Terikat",
    type: "EXPENSE",
    normalBalance: "DEBIT",
    parentCode: "5-0000",
    isPostable: true,
    isSystem: true,
    expenseFunction: "PROGRAM",
    cashFlowCategory: "OPERATING",
    notes: "Reklasifikasi pelepasan dana terikat ISAK 35 — PERLU VERIFIKASI AKUNTAN",
  },
];

const DEFAULT_CASH_BANKS: ReadonlyArray<{
  accountCode: string;
  name: string;
  kind: CashBankKind;
  bankName?: string;
}> = [
  { accountCode: "1-1100", name: "Kas Operasional Tunai", kind: "CASH" },
  {
    accountCode: "1-1200",
    name: "Bank Operasional Yayasan",
    kind: "BANK",
    bankName: "BSI / Operasional (Contoh)",
  },
  {
    accountCode: "1-1300",
    name: "Bank Dana Terikat Pembangunan",
    kind: "BANK",
    bankName: "BSI / Dana Terikat (Contoh)",
  },
];

export async function syncFinanceDraftSeeds(
  prisma: PrismaClient,
  adminUserId: string
): Promise<void> {
  console.log("-> Menyinkronkan pengaturan coa_validated & draf bagan akun (COA)...");

  const existingSetting = await prisma.appSetting.findUnique({
    where: { key: "coa_validated" },
  });
  if (!existingSetting) {
    await prisma.appSetting.create({
      data: {
        key: "coa_validated",
        value: {
          validated: false,
          status: "DRAFT",
          validatedAt: null,
          validatedBy: null,
          note: "Bagan akun contoh, belum divalidasi akuntan (PERLU VERIFIKASI AKUNTAN)",
        },
        description: "Status validasi bagan akun (COA) oleh akuntan yayasan",
        updatedBy: adminUserId,
      },
    });
  }

  const coaByCode = new Map<string, string>();
  for (const item of DRAFT_COA_ITEMS) {
    const parentId = item.parentCode ? (coaByCode.get(item.parentCode) ?? null) : null;
    const existingCoa = await prisma.chartOfAccount.findUnique({
      where: { code: item.code },
      select: { id: true },
    });
    if (existingCoa) {
      coaByCode.set(item.code, existingCoa.id);
      continue;
    }
    const created = await prisma.chartOfAccount.create({
      data: {
        code: item.code,
        name: item.name,
        type: item.type,
        normalBalance: item.normalBalance,
        parentId,
        isPostable: item.isPostable,
        isCashBank: item.isCashBank ?? false,
        cashFlowCategory: item.cashFlowCategory ?? null,
        expenseFunction: item.expenseFunction ?? null,
        isSystem: item.isSystem ?? false,
        isActive: true,
        notes: item.notes ?? null,
      },
      select: { id: true },
    });
    coaByCode.set(item.code, created.id);
  }

  for (const cb of DEFAULT_CASH_BANKS) {
    const accountId = coaByCode.get(cb.accountCode);
    if (!accountId) continue;
    await prisma.cashBankAccount.upsert({
      where: { accountId },
      update: {},
      create: {
        accountId,
        name: cb.name,
        kind: cb.kind,
        bankName: cb.bankName ?? null,
        isActive: true,
      },
    });
  }

  const existingFy = await prisma.fiscalYear.findUnique({ where: { code: "2026" } });
  if (!existingFy) {
    const fy = await prisma.fiscalYear.create({
      data: {
        code: "2026",
        startDate: new Date("2026-01-01T00:00:00.000Z"),
        endDate: new Date("2026-12-31T00:00:00.000Z"),
        status: "OPEN",
      },
    });
    const periods = Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      const startDate = new Date(Date.UTC(2026, idx, 1));
      const endDate = new Date(Date.UTC(2026, idx + 1, 0));
      return {
        fiscalYearId: fy.id,
        periodNo: m,
        startDate,
        endDate,
        status: "OPEN" as const,
      };
    });
    await prisma.accountingPeriod.createMany({ data: periods });
  }

  const seqDefs = [
    { scope: "JOURNAL" as const, prefix: "JRN-2026-" },
    { scope: "TRANSACTION" as const, prefix: "TRX-2026-" },
  ];
  for (const seq of seqDefs) {
    const existingSeq = await prisma.numberSequence.findFirst({
      where: { scope: seq.scope, year: 2026 },
    });
    if (!existingSeq) {
      await prisma.numberSequence.create({
        data: {
          scope: seq.scope,
          year: 2026,
          prefix: seq.prefix,
          nextValue: BigInt(1),
          padLength: 5,
        },
      });
    }
  }

  const defaultCategories = [
    {
      type: "INCOME" as const,
      name: "Donasi Umum / Tanpa Pembatasan (DRAFT)",
      accountCode: "4-1100",
      defaultNetAssetClass: "WITHOUT_RESTRICTION" as const,
      sortOrder: 10,
    },
    {
      type: "INCOME" as const,
      name: "Donasi Terikat Program / Pembangunan (DRAFT)",
      accountCode: "4-1200",
      defaultNetAssetClass: "WITH_RESTRICTION" as const,
      sortOrder: 20,
    },
    {
      type: "EXPENSE" as const,
      name: "Beban Program Sosial & Santunan (DRAFT)",
      accountCode: "5-1100",
      defaultNetAssetClass: "WITHOUT_RESTRICTION" as const,
      sortOrder: 30,
    },
    {
      type: "EXPENSE" as const,
      name: "Beban Program Terikat / Pembangunan (DRAFT)",
      accountCode: "5-1200",
      defaultNetAssetClass: "WITH_RESTRICTION" as const,
      sortOrder: 40,
    },
    {
      type: "EXPENSE" as const,
      name: "Beban Operasional Kantor & ATK (DRAFT)",
      accountCode: "5-2100",
      defaultNetAssetClass: "WITHOUT_RESTRICTION" as const,
      sortOrder: 50,
    },
    {
      type: "EXPENSE" as const,
      name: "Beban Penggalangan Dana (DRAFT)",
      accountCode: "5-3100",
      defaultNetAssetClass: "WITHOUT_RESTRICTION" as const,
      sortOrder: 60,
    },
  ];
  for (const cat of defaultCategories) {
    const accountId = coaByCode.get(cat.accountCode);
    if (!accountId) continue;
    await prisma.transactionCategory.upsert({
      where: { type_name: { type: cat.type, name: cat.name } },
      update: {},
      create: {
        type: cat.type,
        name: cat.name,
        accountId,
        defaultNetAssetClass: cat.defaultNetAssetClass,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
    });
  }
}

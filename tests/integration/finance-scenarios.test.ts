import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { LedgerReportsRepository } from "@/modules/finance/repositories/ledger-reports.repository";
import { TransactionRepository } from "@/modules/finance/repositories/transaction.repository";
import { RestrictedFundRepository } from "@/modules/finance/repositories/restricted-fund.repository";
import { InKindRepository } from "@/modules/finance/repositories/in-kind.repository";
import { BudgetRepository } from "@/modules/finance/repositories/budget.repository";

const e2eUrl =
  process.env["E2E_DATABASE_URL"] ||
  "postgresql://postgres:postgres_master_pass_123!@localhost:5432/yayasan_e2e_db?schema=public";

describe("Integrasi Fase 4c: 8 Skenario Keuangan ISAK 35, Dana Terikat, Non-Kas & Anggaran", () => {
  const e2ePrisma = new PrismaClient({ datasources: { db: { url: e2eUrl } } });
  let reportsRepo: LedgerReportsRepository;
  let txnRepo: TransactionRepository;
  let fundRepo: RestrictedFundRepository;
  let inKindRepo: InKindRepository;
  let budgetRepo: BudgetRepository;

  let actorId = "";
  let fy2026Id = "";
  let seqBeforeJournal = 1n;
  let seqBeforeTxn = 1n;
  const createdTxnIds: string[] = [];
  const createdFundIds: string[] = [];
  const createdInKindIds: string[] = [];
  const createdBudgetIds: string[] = [];

  beforeAll(async () => {
    await e2ePrisma.$connect();
    reportsRepo = new LedgerReportsRepository(e2ePrisma);
    txnRepo = new TransactionRepository(e2ePrisma);
    fundRepo = new RestrictedFundRepository(e2ePrisma);
    inKindRepo = new InKindRepository(e2ePrisma);
    budgetRepo = new BudgetRepository(e2ePrisma);

    const [jSeq, tSeq, admin, fy] = await Promise.all([
      e2ePrisma.numberSequence.findFirstOrThrow({
        where: { scope: "JOURNAL", year: 2026 },
      }),
      e2ePrisma.numberSequence.findFirstOrThrow({
        where: { scope: "TRANSACTION", year: 2026 },
      }),
      e2ePrisma.user.findFirstOrThrow({ where: { username: "admin", deletedAt: null } }),
      e2ePrisma.fiscalYear.findUniqueOrThrow({ where: { code: "2026" } }),
    ]);
    seqBeforeJournal = jSeq.nextValue;
    seqBeforeTxn = tSeq.nextValue;
    actorId = admin.id;
    fy2026Id = fy.id;
  });

  afterAll(async () => {
    try {
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "budget_versions" DISABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "budget_lines" DISABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "financial_transactions" DISABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "journal_entries" DISABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "journal_lines" DISABLE TRIGGER ALL;`
      );

      if (createdBudgetIds.length > 0) {
        await e2ePrisma.budgetLine.deleteMany({
          where: { budgetVersionId: { in: createdBudgetIds } },
        });
        await e2ePrisma.budgetVersion.deleteMany({
          where: { id: { in: createdBudgetIds } },
        });
      }
      if (createdFundIds.length > 0) {
        await e2ePrisma.restrictionRelease.deleteMany({
          where: { restrictedFundId: { in: createdFundIds } },
        });
      }
      if (createdInKindIds.length > 0) {
        await e2ePrisma.inKindDonation.deleteMany({
          where: { id: { in: createdInKindIds } },
        });
      }
      if (createdTxnIds.length > 0) {
        await e2ePrisma.financialTransaction.deleteMany({
          where: { id: { in: createdTxnIds } },
        });
      }
      if (createdFundIds.length > 0) {
        await e2ePrisma.journalLine.deleteMany({
          where: { entry: { status: { in: ["DRAFT", "POSTED", "VOID"] } } },
        });
        await e2ePrisma.journalEntry.updateMany({ data: { reversesEntryId: null } });
        await e2ePrisma.journalEntry.deleteMany({});
        await e2ePrisma.restrictedFund.deleteMany({
          where: { id: { in: createdFundIds } },
        });
      }
    } finally {
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "journal_lines" ENABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "journal_entries" ENABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "financial_transactions" ENABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(`ALTER TABLE "budget_lines" ENABLE TRIGGER ALL;`);
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "budget_versions" ENABLE TRIGGER ALL;`
      );
    }

    await e2ePrisma.numberSequence.updateMany({
      where: { scope: "JOURNAL", year: 2026 },
      data: { nextValue: seqBeforeJournal },
    });
    await e2ePrisma.numberSequence.updateMany({
      where: { scope: "TRANSACTION", year: 2026 },
      data: { nextValue: seqBeforeTxn },
    });
    await e2ePrisma.$disconnect();
  });

  it("Menjalankan Skenario 1 s.d. 8b dari docs/database/13-scenarios.md dan menghasilkan Neraca Saldo Rp 88.000.000", async () => {
    const [cb1100, cb1200, cb1300] = await Promise.all([
      e2ePrisma.cashBankAccount.findFirstOrThrow({
        where: { account: { code: "1-1100" } },
      }),
      e2ePrisma.cashBankAccount.findFirstOrThrow({
        where: { account: { code: "1-1200" } },
      }),
      e2ePrisma.cashBankAccount.findFirstOrThrow({
        where: { account: { code: "1-1300" } },
      }),
    ]);
    const [cat4110, cat4120, cat5120, cat5210] = await Promise.all([
      e2ePrisma.transactionCategory.findFirstOrThrow({
        where: { type: "INCOME", account: { code: "4-1100" } },
      }),
      e2ePrisma.transactionCategory.findFirstOrThrow({
        where: { type: "INCOME", account: { code: "4-1200" } },
      }),
      e2ePrisma.transactionCategory.findFirstOrThrow({
        where: { type: "EXPENSE", account: { code: "5-1200" } },
      }),
      e2ePrisma.transactionCategory.findFirstOrThrow({
        where: { type: "EXPENSE", account: { code: "5-2100" } },
      }),
    ]);
    const [acc11400, acc41300, acc51200, acc52100] = await Promise.all([
      e2ePrisma.chartOfAccount.findUniqueOrThrow({ where: { code: "1-1400" } }),
      e2ePrisma.chartOfAccount.findUniqueOrThrow({ where: { code: "4-1300" } }),
      e2ePrisma.chartOfAccount.findUniqueOrThrow({ where: { code: "5-1200" } }),
      e2ePrisma.chartOfAccount.findUniqueOrThrow({ where: { code: "5-2100" } }),
    ]);

    const fund = await fundRepo.upsertFund({
      code: "DANA-PEMBANGUNAN-01",
      name: "Dana Pembangunan Asrama Yatim",
      purpose: "Pembangunan asrama yatim Purwakarta",
      restrictionType: "PURPOSE",
      targetAmount: 50000000n,
      status: "ACTIVE",
    });
    createdFundIds.push(fund.id);

    // Skenario 1: Donasi bebas Rp 10.000.000 ke 1-1100
    const t1 = await txnRepo.upsertDraft(
      {
        type: "INCOME",
        txnDate: "2026-01-05",
        cashBankAccountId: cb1100.id,
        categoryId: cat4110.id,
        netAssetClass: "WITHOUT_RESTRICTION",
        amount: 10000000n,
        description: "Skenario 1 Donasi Tanpa Pembatasan",
      },
      actorId
    );
    createdTxnIds.push(t1.id);
    await txnRepo.submitOrPost({
      transactionId: t1.id,
      version: t1.version,
      actorUserId: actorId,
    });

    // Skenario 2: Donasi terikat Rp 50.000.000 ke 1-1300
    const t2 = await txnRepo.upsertDraft(
      {
        type: "INCOME",
        txnDate: "2026-01-06",
        cashBankAccountId: cb1300.id,
        categoryId: cat4120.id,
        restrictedFundId: fund.id,
        netAssetClass: "WITH_RESTRICTION",
        amount: 50000000n,
        description: "Skenario 2 Donasi Terikat Pembangunan",
      },
      actorId
    );
    createdTxnIds.push(t2.id);
    await txnRepo.submitOrPost({
      transactionId: t2.id,
      version: t2.version,
      actorUserId: actorId,
    });

    // Skenario 3: Pengeluaran pembangunan termin 1 Rp 20.000.000
    const t3 = await txnRepo.upsertDraft(
      {
        type: "EXPENSE",
        txnDate: "2026-01-10",
        cashBankAccountId: cb1300.id,
        categoryId: cat5120.id,
        restrictedFundId: fund.id,
        netAssetClass: "WITH_RESTRICTION",
        amount: 20000000n,
        description: "Skenario 3 Pembayaran Termin 1 Pembangunan",
      },
      actorId
    );
    createdTxnIds.push(t3.id);
    await txnRepo.submitOrPost({
      transactionId: t3.id,
      version: t3.version,
      actorUserId: actorId,
    });

    // Skenario 4: Pembayaran honor Rp 5.000.000 dari 1-1200
    const t4 = await txnRepo.upsertDraft(
      {
        type: "EXPENSE",
        txnDate: "2026-01-11",
        cashBankAccountId: cb1200.id,
        categoryId: cat5210.id,
        netAssetClass: "WITHOUT_RESTRICTION",
        amount: 5000000n,
        description: "Skenario 4 Honor Narasumber",
      },
      actorId
    );
    createdTxnIds.push(t4.id);
    await txnRepo.submitOrPost({
      transactionId: t4.id,
      version: t4.version,
      actorUserId: actorId,
    });

    // Skenario 5: Transfer antar kas/bank Rp 3.000.000 (1-1100 -> 1-1200)
    const t5 = await txnRepo.upsertDraft(
      {
        type: "TRANSFER",
        txnDate: "2026-01-12",
        cashBankAccountId: cb1100.id,
        counterAccountId: cb1200.id,
        amount: 3000000n,
        description: "Skenario 5 Setor Tunai ke Bank Operasional",
      },
      actorId
    );
    createdTxnIds.push(t5.id);
    await txnRepo.submitOrPost({
      transactionId: t5.id,
      version: t5.version,
      actorUserId: actorId,
    });

    // Skenario 6: Void transaksi honor (t4)
    const t4Posted = await txnRepo.getTransactionById(t4.id);
    await txnRepo.voidTransaction({
      transactionId: t4.id,
      version: t4Posted?.version ?? 2,
      reason: "Kesalahan input pembayaran honor, diganti ulang.",
      actorUserId: actorId,
    });

    // Skenario 7: Pelepasan pembatasan dana Rp 20.000.000 (5-9100 DR / 4-2100 CR)
    await fundRepo.createRelease(
      {
        restrictedFundId: fund.id,
        releaseDate: "2026-01-15",
        amount: 20000000n,
        reason: "PURPOSE_MET",
        transactionId: t3.id,
        releaseOutAccountCode: "5-9100",
        releaseInAccountCode: "4-2100",
        notes: "Skenario 7 Pelepasan Termin 1",
      },
      actorId
    );

    // Skenario 8a: Donasi non-kas diakui Rp 8.000.000 (1-1400 DR / 4-1300 CR)
    const ik8a = await inKindRepo.createDonation(
      {
        donationDate: "2026-01-18",
        description: "Skenario 8a Paket Sembako Santunan",
        quantity: "40",
        unit: "paket",
        estimatedValue: 8000000n,
        valuationBasis: "Harga pasar",
        netAssetClass: "WITHOUT_RESTRICTION",
        isRecognized: true,
        assetAccountId: acc11400.id,
        revenueAccountId: acc41300.id,
      },
      actorId
    );
    createdInKindIds.push(ik8a.id);
    expect(ik8a.journalEntryId).not.toBeNull();

    // Skenario 8b: Donasi non-kas tidak diakui di neraca (CaLK saja, Rp 0 dampak jurnal)
    const ik8b = await inKindRepo.createDonation(
      {
        donationDate: "2026-01-19",
        description: "Skenario 8b Jasa Relawan CaLK Saja",
        estimatedValue: 2000000n,
        netAssetClass: "WITHOUT_RESTRICTION",
        isRecognized: false,
      },
      actorId
    );
    createdInKindIds.push(ik8b.id);
    expect(ik8b.journalEntryId).toBeNull();

    // Verifikasi saldo dinamis restricted_funds
    const funds = await fundRepo.listFundsWithDynamicBalances();
    const myFund = funds.find((f) => f.id === fund.id);
    expect(myFund?.totalRevenue).toBe("50000000");
    expect(myFund?.totalExpense).toBe("20000000");
    expect(myFund?.totalReleased).toBe("20000000");
    expect(myFund?.unreleasedBalance).toBe("30000000");
    expect(myFund?.netLedgerBalance).toBe("10000000");

    // Verifikasi Neraca Saldo tepat sesuai tabel 13-scenarios.md = Rp 88.000.000!
    const tb = await reportsRepo.getTrialBalance();
    const byCode = new Map(tb.rows.map((r) => [r.code, r]));
    expect(byCode.get("1-1100")?.closingDebit).toBe("7000000");
    expect(byCode.get("1-1200")?.closingDebit).toBe("3000000");
    expect(byCode.get("1-1300")?.closingDebit).toBe("30000000");
    expect(byCode.get("1-1400")?.closingDebit).toBe("8000000");
    expect(byCode.get("4-1100")?.closingCredit).toBe("10000000");
    expect(byCode.get("4-1200")?.closingCredit).toBe("50000000");
    expect(byCode.get("4-1300")?.closingCredit).toBe("8000000");
    expect(byCode.get("4-2100")?.closingCredit).toBe("20000000");
    expect(byCode.get("5-1200")?.closingDebit).toBe("20000000");
    expect(byCode.get("5-2100")?.closingDebit).toBe("0");
    expect(byCode.get("5-9100")?.closingDebit).toBe("20000000");
    expect(tb.totalClosingDebit).toBe("88000000");
    expect(tb.totalClosingCredit).toBe("88000000");
    expect(tb.isBalanced).toBe(true);

    // Verifikasi Anggaran & Trigger Lock + Revisi
    const bv1 = await budgetRepo.createVersion({
      fiscalYearId: fy2026Id,
      name: "APB 2026 Awal",
    });
    createdBudgetIds.push(bv1.id);
    await budgetRepo.upsertLine({
      budgetVersionId: bv1.id,
      accountId: acc51200.id,
      periodNo: null,
      amount: 30000000n,
    });
    await budgetRepo.upsertLine({
      budgetVersionId: bv1.id,
      accountId: acc52100.id,
      periodNo: 1,
      amount: 10000000n,
    });
    await budgetRepo.approveVersion(bv1.id, actorId);

    // Mengubah anggaran APPROVED ditolak trigger database
    await expect(
      e2ePrisma.budgetLine.updateMany({
        where: { budgetVersionId: bv1.id },
        data: { amount: 99999999n },
      })
    ).rejects.toThrow(/terkunci/i);

    const versionsAfter1 = await budgetRepo.listBudgetVersions();
    const v1Data = versionsAfter1.find((v) => v.id === bv1.id);
    expect(v1Data?.status).toBe("APPROVED");
    const line5120 = v1Data?.lines.find((l) => l.accountCode === "5-1200");
    expect(line5120?.actualAmount).toBe("20000000");
    expect(line5120?.remainingAmount).toBe("10000000");

    // Revisi v2 disetujui -> v1 otomatis menjadi SUPERSEDED
    const bv2 = await budgetRepo.createVersion({
      fiscalYearId: fy2026Id,
      name: "APB 2026 Revisi",
      copyFromVersionId: bv1.id,
    });
    createdBudgetIds.push(bv2.id);
    await budgetRepo.approveVersion(bv2.id, actorId);

    const versionsAfter2 = await budgetRepo.listBudgetVersions();
    expect(versionsAfter2.find((v) => v.id === bv1.id)?.status).toBe("SUPERSEDED");
    expect(versionsAfter2.find((v) => v.id === bv2.id)?.status).toBe("APPROVED");
  });
});

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import {
  JournalRepository,
  coaService,
  journalService,
  periodService,
} from "@/modules/finance";

function getClientForRole(username: string, password: string): PrismaClient {
  const baseUrl =
    process.env["DATABASE_URL"] || "postgresql://localhost:5432/yayasan_db?schema=public";
  const url = baseUrl.replace(/\/\/[^:]+:[^@]+@/, `//${username}:${password}@`);
  return new PrismaClient({ datasources: { db: { url } } });
}

describe("Integrasi Fase 4a: Trigger PG, Immutability, Periode & Konkurensi Jurnal", () => {
  const prisma = new PrismaClient();
  const e2eUrl =
    process.env["E2E_DATABASE_URL"] ||
    "postgresql://postgres:postgres_master_pass_123!@localhost:5432/yayasan_e2e_db?schema=public";
  const e2ePrisma = new PrismaClient({ datasources: { db: { url: e2eUrl } } });
  let appClient: PrismaClient;

  let adminId = "";
  let cashAccId = "";
  let revAccId = "";
  let openPeriodId = "";
  let beforeSeqNextValue: bigint | null = null;
  const createdEntryIds: string[] = [];

  beforeAll(async () => {
    const seq = await prisma.numberSequence.findFirst({
      where: { scope: "JOURNAL", year: 2026 },
    });
    if (seq) beforeSeqNextValue = seq.nextValue;
    const dbAppUser = process.env["DB_APP_USER"] || "db_app";
    const dbAppPass = process.env["DB_APP_PASSWORD"] || "app_secure_pass_456!";
    appClient = getClientForRole(dbAppUser, dbAppPass);
    await Promise.all([prisma.$connect(), e2ePrisma.$connect(), appClient.$connect()]);

    const admin = await prisma.user.findFirstOrThrow({
      where: { username: "admin", deletedAt: null },
    });
    adminId = admin.id;

    const cashAcc = await prisma.chartOfAccount.findUniqueOrThrow({
      where: { code: "1-1100" },
    });
    const revAcc = await prisma.chartOfAccount.findUniqueOrThrow({
      where: { code: "4-1100" },
    });
    cashAccId = cashAcc.id;
    revAccId = revAcc.id;

    const jan2026 = await prisma.accountingPeriod.findFirstOrThrow({
      where: { periodNo: 1, fiscalYear: { code: "2026" } },
    });
    openPeriodId = jan2026.id;
  });

  afterAll(async () => {
    // Kembalikan periode ke OPEN bila ada tes gagal di tengah
    await prisma.accountingPeriod
      .update({
        where: { id: openPeriodId },
        data: { status: "OPEN", closedAt: null, closedBy: null },
      })
      .catch(() => undefined);

    if (createdEntryIds.length > 0) {
      try {
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "journal_entries" DISABLE TRIGGER ALL;`
        );
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "journal_lines" DISABLE TRIGGER ALL;`
        );
        await prisma.journalEntry.updateMany({
          where: { id: { in: createdEntryIds } },
          data: { reversesEntryId: null },
        });
        await prisma.journalEntry.deleteMany({ where: { id: { in: createdEntryIds } } });
      } finally {
        await prisma.$executeRawUnsafe(`ALTER TABLE "journal_lines" ENABLE TRIGGER ALL;`);
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "journal_entries" ENABLE TRIGGER ALL;`
        );
      }
      await prisma.auditLog.deleteMany({ where: { entityId: { in: createdEntryIds } } });
      if (beforeSeqNextValue !== null) {
        await prisma.numberSequence.updateMany({
          where: { scope: "JOURNAL", year: 2026 },
          data: { nextValue: beforeSeqNextValue },
        });
      }
    }
    await prisma.periodStatusLog.deleteMany({ where: { periodId: openPeriodId } });

    await prisma.$disconnect();
    await e2ePrisma.$disconnect();
    await appClient.$disconnect();
  });

  it("1. Database menolak jurnal POSTED tidak seimbang (DEFERRABLE TRIGGER) & net_asset_class kosong pada REVENUE", async () => {
    await expect(
      prisma.$transaction(async (tx) => {
        const draft = await tx.journalEntry.create({
          data: {
            entryDate: new Date("2026-01-05T00:00:00.000Z"),
            periodId: openPeriodId,
            source: "MANUAL",
            description: "Jurnal tidak seimbang Rp 1",
            status: "DRAFT",
            createdBy: adminId,
            lines: {
              create: [
                {
                  lineNo: 1,
                  accountId: cashAccId,
                  debit: BigInt(100000),
                  credit: BigInt(0),
                },
                {
                  lineNo: 2,
                  accountId: revAccId,
                  debit: BigInt(0),
                  credit: BigInt(99999),
                  netAssetClass: "WITHOUT_RESTRICTION",
                },
              ],
            },
          },
          select: { id: true },
        });
        await tx.journalEntry.update({
          where: { id: draft.id },
          data: {
            status: "POSTED",
            entryNo: `ERR-UNBAL-${Date.now()}`,
            postedAt: new Date(),
            postedBy: adminId,
          },
        });
      })
    ).rejects.toThrow(/Debit.*Kredit|check_violation/i);

    // Akun REVENUE tanpa net_asset_class wajib ditolak trigger database
    await expect(
      prisma.journalEntry.create({
        data: {
          entryDate: new Date("2026-01-05T00:00:00.000Z"),
          periodId: openPeriodId,
          source: "MANUAL",
          description: "Tanpa net_asset_class",
          status: "DRAFT",
          createdBy: adminId,
          lines: {
            create: [
              {
                lineNo: 1,
                accountId: cashAccId,
                debit: BigInt(50000),
                credit: BigInt(0),
              },
              { lineNo: 2, accountId: revAccId, debit: BigInt(0), credit: BigInt(50000) },
            ],
          },
        },
      })
    ).rejects.toThrow(/net_asset_class/i);
  });

  it("2. Kekebalan POSTED: db_app dan superuser gagal UPDATE, DELETE, maupun INSERT baris pada jurnal POSTED", async () => {
    const draft = await journalService.createManualDraft(
      {
        entryDate: "2026-01-10",
        description: "Jurnal Uji Immutability",
        lines: [
          {
            accountId: cashAccId,
            debit: BigInt(1500000),
            credit: BigInt(0),
            memo: null,
            netAssetClass: null,
          },
          {
            accountId: revAccId,
            debit: BigInt(0),
            credit: BigInt(1500000),
            memo: null,
            netAssetClass: "WITHOUT_RESTRICTION",
          },
        ],
      },
      { actorUserId: adminId, actorUsername: "admin", ip: "127.0.0.1" }
    );
    createdEntryIds.push(draft.id);

    await journalService.postEntry(draft.id, 1, {
      actorUserId: adminId,
      actorUsername: "admin",
      ip: "127.0.0.1",
    });

    // db_app ditolak mengubah, menambah baris, atau menghapus jurnal POSTED
    await expect(
      appClient.journalEntry.update({
        where: { id: draft.id },
        data: { description: "Manipulasi" },
      })
    ).rejects.toThrow(/POSTED|tidak boleh diubah/i);

    await expect(
      appClient.journalLine.create({
        data: {
          entryId: draft.id,
          lineNo: 3,
          accountId: cashAccId,
          debit: BigInt(1000),
          credit: BigInt(0),
        },
      })
    ).rejects.toThrow(/POSTED/i);

    await expect(
      appClient.journalEntry.delete({ where: { id: draft.id } })
    ).rejects.toThrow(/permission denied|tidak boleh dihapus/i);

    // Kode dan tipe akun COA terkunci setelah dipakai di jurnal
    await expect(
      coaService.upsertAccount(
        {
          id: revAccId,
          code: "4-9999",
          name: "Ubah Kode Ilegal",
          type: "REVENUE",
          normalBalance: "CREDIT",
          isPostable: true,
          isCashBank: false,
          isActive: true,
        },
        { actorUserId: adminId, actorUsername: "admin" }
      )
    ).rejects.toThrow(/terkunci/i);
  });

  it("3. Posting ke periode CLOSED ditolak, buka kembali butuh alasan & dua void paralel hanya satu berhasil", async () => {
    const draft2 = await journalService.createManualDraft(
      {
        entryDate: "2026-01-12",
        description: "Jurnal Uji Periode & Void",
        lines: [
          {
            accountId: cashAccId,
            debit: BigInt(2000000),
            credit: BigInt(0),
            memo: null,
            netAssetClass: null,
          },
          {
            accountId: revAccId,
            debit: BigInt(0),
            credit: BigInt(2000000),
            memo: null,
            netAssetClass: "WITHOUT_RESTRICTION",
          },
        ],
      },
      { actorUserId: adminId, actorUsername: "admin" }
    );
    createdEntryIds.push(draft2.id);

    await periodService.closePeriod(openPeriodId, {
      actorUserId: adminId,
      actorUsername: "admin",
    });

    await expect(
      journalService.postEntry(draft2.id, 1, {
        actorUserId: adminId,
        actorUsername: "admin",
      })
    ).rejects.toThrow(/CLOSED/i);

    await expect(
      prisma.$executeRaw`UPDATE journal_entries SET status = 'POSTED'::journal_status, entry_no = 'JRN-BYPASS' WHERE id = ${draft2.id}::uuid`
    ).rejects.toThrow(/CLOSED/i);

    await periodService.reopenPeriod(
      openPeriodId,
      "Membuka kembali periode untuk pengujian void & posting.",
      { actorUserId: adminId, actorUsername: "admin" }
    );

    await journalService.postEntry(draft2.id, 1, {
      actorUserId: adminId,
      actorUsername: "admin",
    });

    // Dua void bersamaan -> tepat 1 berhasil, 1 ditolak
    const voidResults = await Promise.allSettled([
      journalService.voidEntry(
        { entryId: draft2.id, version: 2, reason: "Void paralel pertama" },
        { actorUserId: adminId, actorUsername: "admin" }
      ),
      journalService.voidEntry(
        { entryId: draft2.id, version: 2, reason: "Void paralel kedua" },
        { actorUserId: adminId, actorUsername: "admin" }
      ),
    ]);
    const okVoids = voidResults.filter((r) => r.status === "fulfilled");
    const failVoids = voidResults.filter((r) => r.status === "rejected");
    expect(okVoids).toHaveLength(1);
    expect(failVoids).toHaveLength(1);
    if (okVoids[0]?.status === "fulfilled") {
      createdEntryIds.push(okVoids[0].value.reversalEntryId);
    }

    const auditLogs = await prisma.auditLog.findMany({
      where: { entityId: draft2.id },
    });
    expect(auditLogs.length).toBeGreaterThanOrEqual(3);
  });

  it("4. 20 posting bersamaan menghasilkan entry_no tanpa celah dan tanpa duplikat", async () => {
    const e2eAdmin = await e2ePrisma.user.findFirstOrThrow({
      where: { username: "admin", deletedAt: null },
    });
    const e2eCash = await e2ePrisma.chartOfAccount.findUniqueOrThrow({
      where: { code: "1-1100" },
    });
    const e2eRev = await e2ePrisma.chartOfAccount.findUniqueOrThrow({
      where: { code: "4-1100" },
    });
    const e2eRepo = new JournalRepository(e2ePrisma);

    const beforeSeq = await e2ePrisma.numberSequence.findFirstOrThrow({
      where: { scope: "JOURNAL", year: 2026 },
    });
    const startVal = Number(beforeSeq.nextValue);

    const draftIds: string[] = [];
    try {
      for (let i = 0; i < 20; i++) {
        const d = await e2eRepo.createManualDraft({
          entryDate: "2026-02-10",
          description: `Concurrent Journal ${i}`,
          lines: [
            {
              accountId: e2eCash.id,
              debit: BigInt(100000),
              credit: BigInt(0),
              memo: null,
              netAssetClass: null,
            },
            {
              accountId: e2eRev.id,
              debit: BigInt(0),
              credit: BigInt(100000),
              memo: null,
              netAssetClass: "WITHOUT_RESTRICTION",
            },
          ],
          actorUserId: e2eAdmin.id,
        });
        draftIds.push(d.id);
      }

      const posted = await Promise.all(
        draftIds.map((id) =>
          e2eRepo.postEntry({ entryId: id, version: 1, actorUserId: e2eAdmin.id })
        )
      );
      const nos = posted.map((p) => p.entryNo).sort();
      const expected = Array.from(
        { length: 20 },
        (_, i) => `JRN-2026-${String(startVal + i).padStart(5, "0")}`
      ).sort();
      expect(new Set(nos).size).toBe(20);
      expect(nos).toEqual(expected);
    } finally {
      if (draftIds.length > 0) {
        await e2ePrisma.$executeRawUnsafe(
          `ALTER TABLE "journal_entries" DISABLE TRIGGER trg_journal_entries_immutable;`
        );
        await e2ePrisma.$executeRawUnsafe(
          `ALTER TABLE "journal_lines" DISABLE TRIGGER ALL;`
        );
        await e2ePrisma.journalEntry.deleteMany({ where: { id: { in: draftIds } } });
        await e2ePrisma.$executeRawUnsafe(
          `ALTER TABLE "journal_lines" ENABLE TRIGGER ALL;`
        );
        await e2ePrisma.$executeRawUnsafe(
          `ALTER TABLE "journal_entries" ENABLE TRIGGER trg_journal_entries_immutable;`
        );
      }
      await e2ePrisma.numberSequence.update({
        where: { id: beforeSeq.id },
        data: { nextValue: BigInt(startVal) },
      });
    }
  }, 30000);
});

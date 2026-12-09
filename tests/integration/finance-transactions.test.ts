import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { PartyCategoryRepository } from "@/modules/finance/repositories/party-category.repository";
import { ApprovalRepository } from "@/modules/finance/repositories/approval.repository";
import { TransactionRepository } from "@/modules/finance/repositories/transaction.repository";

const e2eUrl =
  process.env["E2E_DATABASE_URL"] ||
  "postgresql://postgres:postgres_master_pass_123!@localhost:5432/yayasan_e2e_db?schema=public";

describe("Integrasi Fase 4b: Transaksi, Lampiran Privat, Pihak & Approval Berjenjang", () => {
  const e2ePrisma = new PrismaClient({ datasources: { db: { url: e2eUrl } } });
  let partyRepo: PartyCategoryRepository;
  let approvalRepo: ApprovalRepository;
  let txnRepo: TransactionRepository;

  const createdUserIds: string[] = [];
  const createdPartyIds: string[] = [];
  const createdPolicyIds: string[] = [];
  const createdTxnIds: string[] = [];
  const createdMediaIds: string[] = [];
  let seqBeforeJournal = 1n;
  let seqBeforeTxn = 1n;

  let bendaharaId = "";
  let ketuaId = "";
  let ketuaRoleId = "";
  let kasId = "";
  let expenseCatId = "";
  let incomeCatId = "";

  beforeAll(async () => {
    await e2ePrisma.$connect();
    partyRepo = new PartyCategoryRepository(e2ePrisma);
    approvalRepo = new ApprovalRepository(e2ePrisma);
    txnRepo = new TransactionRepository(e2ePrisma);

    const [jSeq, tSeq] = await Promise.all([
      e2ePrisma.numberSequence.findFirstOrThrow({
        where: { scope: "JOURNAL", year: 2026 },
      }),
      e2ePrisma.numberSequence.findFirstOrThrow({
        where: { scope: "TRANSACTION", year: 2026 },
      }),
    ]);
    seqBeforeJournal = jSeq.nextValue;
    seqBeforeTxn = tSeq.nextValue;

    const admin = await e2ePrisma.user.findFirstOrThrow({
      where: { username: "admin", deletedAt: null },
    });
    const passHash = admin.passwordHash;
    const [ketuaRole, bendaharaRole] = await Promise.all([
      e2ePrisma.role.findUniqueOrThrow({ where: { code: "KETUA" } }),
      e2ePrisma.role.findUniqueOrThrow({ where: { code: "BENDAHARA" } }),
    ]);
    ketuaRoleId = ketuaRole.id;

    const suffix = Date.now().toString(36);
    const uBend = await e2ePrisma.user.create({
      data: {
        username: `u4b_bend_${suffix}`,
        email: `u4b_bend_${suffix}@example.local`,
        name: "Bendahara Uji 4b",
        passwordHash: passHash,
        userRoles: { create: [{ roleId: bendaharaRole.id, assignedBy: admin.id }] },
      },
    });
    const uKet = await e2ePrisma.user.create({
      data: {
        username: `u4b_ket_${suffix}`,
        email: `u4b_ket_${suffix}@example.local`,
        name: "Ketua Uji 4b",
        passwordHash: passHash,
        userRoles: { create: [{ roleId: ketuaRole.id, assignedBy: admin.id }] },
      },
    });
    bendaharaId = uBend.id;
    ketuaId = uKet.id;
    createdUserIds.push(uBend.id, uKet.id);

    const kas = await e2ePrisma.cashBankAccount.findFirstOrThrow({
      where: { account: { code: "1-1100" } },
    });
    const expCat = await e2ePrisma.transactionCategory.findFirstOrThrow({
      where: { type: "EXPENSE", account: { code: "5-2100" } },
    });
    const incCat = await e2ePrisma.transactionCategory.findFirstOrThrow({
      where: { type: "INCOME", account: { code: "4-1100" } },
    });
    kasId = kas.id;
    expenseCatId = expCat.id;
    incomeCatId = incCat.id;
  });

  afterAll(async () => {
    try {
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "approval_actions" DISABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "financial_transactions" DISABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "transaction_attachments" DISABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "journal_entries" DISABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "journal_lines" DISABLE TRIGGER ALL;`
      );

      if (createdTxnIds.length > 0) {
        const reqs = await e2ePrisma.approvalRequest.findMany({
          where: { transactionId: { in: createdTxnIds } },
          select: { id: true },
        });
        const reqIds = reqs.map((r) => r.id);
        if (reqIds.length > 0) {
          await e2ePrisma.approvalAction.deleteMany({
            where: { requestId: { in: reqIds } },
          });
          await e2ePrisma.approvalRequest.deleteMany({ where: { id: { in: reqIds } } });
        }
        const txns = await e2ePrisma.financialTransaction.findMany({
          where: { id: { in: createdTxnIds } },
          select: { journalEntryId: true },
        });
        const jeIds = txns
          .map((t) => t.journalEntryId)
          .filter((id): id is string => Boolean(id));
        const revIds = (
          await e2ePrisma.journalEntry.findMany({
            where: { reversesEntryId: { in: jeIds } },
            select: { id: true },
          })
        ).map((r) => r.id);
        const allJeIds = [...revIds, ...jeIds];

        await e2ePrisma.transactionAttachment.deleteMany({
          where: { transactionId: { in: createdTxnIds } },
        });
        await e2ePrisma.financialTransaction.deleteMany({
          where: { id: { in: createdTxnIds } },
        });
        if (allJeIds.length > 0) {
          await e2ePrisma.journalLine.deleteMany({
            where: { entryId: { in: allJeIds } },
          });
          await e2ePrisma.journalEntry.updateMany({
            where: { id: { in: allJeIds } },
            data: { reversesEntryId: null },
          });
          await e2ePrisma.journalEntry.deleteMany({ where: { id: { in: allJeIds } } });
        }
        await e2ePrisma.transactionAttachment.deleteMany({
          where: { mediaAssetId: { in: createdMediaIds } },
        });
      }
      if (createdMediaIds.length > 0) {
        await e2ePrisma.mediaAsset.deleteMany({ where: { id: { in: createdMediaIds } } });
      }
      if (createdPolicyIds.length > 0) {
        await e2ePrisma.approvalPolicy.deleteMany({
          where: { id: { in: createdPolicyIds } },
        });
      }
      if (createdPartyIds.length > 0) {
        await e2ePrisma.party.deleteMany({ where: { id: { in: createdPartyIds } } });
      }
      if (createdUserIds.length > 0) {
        await e2ePrisma.userRole.deleteMany({
          where: { userId: { in: createdUserIds } },
        });
        await e2ePrisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
      }
    } finally {
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "journal_lines" ENABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "journal_entries" ENABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "transaction_attachments" ENABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "financial_transactions" ENABLE TRIGGER ALL;`
      );
      await e2ePrisma.$executeRawUnsafe(
        `ALTER TABLE "approval_actions" ENABLE TRIGGER ALL;`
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

  it("1. Party mengenkripsi NPWP (bukan plaintext) & transaksi langsung POST tanpa kebijakan aktif", async () => {
    const party = await partyRepo.upsertParty({
      name: "Donatur Uji 4b",
      isDonor: true,
      isVendor: false,
      isBeneficiary: false,
      taxId: "0123456789012345",
    });
    createdPartyIds.push(party.id);
    expect(party.taxIdMask).toBe("************2345");
    expect((party as unknown as Record<string, unknown>)["taxIdEnc"]).toBeUndefined();

    const rawParty = await e2ePrisma.party.findUniqueOrThrow({ where: { id: party.id } });
    expect(rawParty.taxIdEnc).toBeInstanceOf(Uint8Array);
    expect(Buffer.from(rawParty.taxIdEnc ?? []).toString("utf8")).not.toContain(
      "0123456789012345"
    );

    const txn = await txnRepo.upsertDraft(
      {
        type: "INCOME",
        txnDate: "2026-01-12",
        cashBankAccountId: kasId,
        categoryId: incomeCatId,
        partyId: party.id,
        netAssetClass: "WITHOUT_RESTRICTION",
        amount: BigInt(1500000),
        description: "Donasi tanpa kebijakan aktif",
      },
      bendaharaId
    );
    createdTxnIds.push(txn.id);

    const postRes = await txnRepo.submitOrPost({
      transactionId: txn.id,
      version: txn.version,
      actorUserId: bendaharaId,
    });
    expect(postRes.outcome).toBe("POSTED");
  });

  it("2. Kebijakan approval menolak self-approval (service + DB trigger), lampiran terkunci setelah POSTED & dua void paralel hanya satu menang", async () => {
    const policy = await approvalRepo.upsertPolicy({
      name: "Kebijakan Uji >= 1 jt",
      appliesTo: "EXPENSE",
      minAmount: BigInt(1000000),
      maxAmount: null,
      requiredRoleId: ketuaRoleId,
      stepsRequired: 1,
      forbidSelfApproval: true,
      priority: 99,
      isActive: true,
    });
    createdPolicyIds.push(policy.id);

    const pubMedia = await e2ePrisma.mediaAsset.create({
      data: {
        storageBackend: "LOCAL",
        storageKey: `pub-test-${Date.now()}.png`,
        originalName: "pub.png",
        mime: "image/png",
        sizeBytes: BigInt(100),
        sha256: "abc",
        visibility: "PUBLIC",
        uploadedBy: bendaharaId,
      },
    });
    const privMedia = await e2ePrisma.mediaAsset.create({
      data: {
        storageBackend: "LOCAL",
        storageKey: `priv-test-${Date.now()}.png`,
        originalName: "receipt.png",
        mime: "image/png",
        sizeBytes: BigInt(100),
        sha256: "def",
        visibility: "PRIVATE",
        uploadedBy: bendaharaId,
      },
    });
    createdMediaIds.push(pubMedia.id, privMedia.id);

    const expTxn = await txnRepo.upsertDraft(
      {
        type: "EXPENSE",
        txnDate: "2026-01-14",
        cashBankAccountId: kasId,
        categoryId: expenseCatId,
        netAssetClass: "WITHOUT_RESTRICTION",
        amount: BigInt(2500000),
        description: "Pembelian barang uji approval",
      },
      bendaharaId
    );
    createdTxnIds.push(expTxn.id);

    // Media PUBLIC ditolak trigger DB
    await expect(
      txnRepo.attachMedia({ transactionId: expTxn.id, mediaAssetId: pubMedia.id })
    ).rejects.toThrow(/PRIVATE/i);

    // Media PRIVATE diterima
    await txnRepo.attachMedia({ transactionId: expTxn.id, mediaAssetId: privMedia.id });

    // Submit -> PENDING_APPROVAL
    const submitRes = await txnRepo.submitOrPost({
      transactionId: expTxn.id,
      version: expTxn.version,
      actorUserId: bendaharaId,
    });
    expect(submitRes.outcome).toBe("PENDING_APPROVAL");
    if (submitRes.outcome !== "PENDING_APPROVAL") throw new Error("Expected PENDING");

    // Self-approval ditolak service
    await expect(
      approvalRepo.recordDecision({
        requestId: submitRes.requestId,
        decision: "APPROVE",
        actorUserId: bendaharaId,
      })
    ).rejects.toThrow(/pemisahan tugas|sendiri/i);

    // Self-approval langsung ke DB juga ditolak trigger PostgreSQL
    await expect(
      e2ePrisma.approvalAction.create({
        data: {
          requestId: submitRes.requestId,
          stepNo: 1,
          actorUserId: bendaharaId,
          decision: "APPROVE",
        },
      })
    ).rejects.toThrow(/pemohon dilarang menyetujui/i);

    // Ketua menyetujui -> APPROVED
    const approveRes = await approvalRepo.recordDecision({
      requestId: submitRes.requestId,
      decision: "APPROVE",
      actorUserId: ketuaId,
    });
    expect(approveRes.requestStatus).toBe("APPROVED");

    // approval_actions append-only
    const actions = await e2ePrisma.approvalAction.findMany({
      where: { requestId: submitRes.requestId },
    });
    await expect(
      e2ePrisma.approvalAction.delete({ where: { id: actions[0]?.id ?? "" } })
    ).rejects.toThrow(/append-only/i);

    // Posting transaksi APPROVED -> POSTED
    const loaded = await txnRepo.getTransactionById(expTxn.id);
    expect(loaded?.status).toBe("APPROVED");
    const postedRes = await txnRepo.submitOrPost({
      transactionId: expTxn.id,
      version: loaded?.version ?? 2,
      actorUserId: bendaharaId,
    });
    expect(postedRes.outcome).toBe("POSTED");

    // Lampiran tidak boleh dihapus setelah POSTED (DB trigger)
    await expect(
      e2ePrisma.transactionAttachment.deleteMany({ where: { transactionId: expTxn.id } })
    ).rejects.toThrow(/terkunci permanen|POSTED/i);

    // Soft-delete media asset terlampir juga ditolak
    await expect(
      e2ePrisma.mediaAsset.update({
        where: { id: privMedia.id },
        data: { deletedAt: new Date() },
      })
    ).rejects.toThrow(/terlampir pada transaksi POSTED/i);

    // Dua void paralel: tepat 1 menang
    const afterPost = await txnRepo.getTransactionById(expTxn.id);
    const v = afterPost?.version ?? 4;
    const voidCalls = await Promise.allSettled([
      txnRepo.voidTransaction({
        transactionId: expTxn.id,
        version: v,
        reason: "Void paralel 1",
        actorUserId: ketuaId,
      }),
      txnRepo.voidTransaction({
        transactionId: expTxn.id,
        version: v,
        reason: "Void paralel 2",
        actorUserId: ketuaId,
      }),
    ]);
    expect(voidCalls.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(voidCalls.filter((r) => r.status === "rejected")).toHaveLength(1);
  });
});

import { execSync } from "node:child_process";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";
import { test, expect } from "@playwright/test";
import {
  AUTH_COOKIE_NAME_DEV,
  AUTH_COOKIE_NAME_PROD,
} from "../../src/modules/auth/constants";
import { calculateTotpCode } from "../../src/modules/auth/helpers/totp";
import {
  cleanupE2eUsersByUsernames,
  createE2eActorWithSession,
  isProdE2eTarget,
} from "./helpers/user-e2e-db";

const e2eDbUrl =
  process.env["E2E_DATABASE_URL"] ||
  "postgresql://postgres:postgres_master_pass_123!@localhost:5432/yayasan_e2e_db?schema=public";

const prisma = new PrismaClient({ datasources: { db: { url: e2eDbUrl } } });
const cookieName = isProdE2eTarget ? AUTH_COOKIE_NAME_PROD : AUTH_COOKIE_NAME_DEV;

const suffix = Date.now();
const saUsername = `e2e_fin_sa_${suffix}`;
const bendaharaUsername = `e2e_fin_ben_${suffix}`;
const ketuaUsername = `e2e_fin_ket_${suffix}`;
const editorUsername = `e2e_fin_ed_${suffix}`;
const userPass = "KunciFin#2026@YayasanPurwakarta";

let saToken = "";
let saSecret: Buffer = Buffer.alloc(0);
let bendaharaToken = "";
let ketuaToken = "";
let ketuaSecret: Buffer = Buffer.alloc(0);
let editorToken = "";
let createdPolicyId = "";
let createdTxnId = "";
let createdAssetId = "";
let createdAssetKey = "";

function buildCookie(token: string) {
  return [
    {
      name: cookieName,
      value: token,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax" as const,
      secure: isProdE2eTarget,
    },
  ];
}

function buildStep(): bigint {
  return BigInt(Math.floor(Date.now() / 30_000));
}

function runDbSql(sql: string): void {
  if (isProdE2eTarget) {
    execSync("docker exec -i yayasan_postgres_prod psql -U postgres -d yayasan_db", {
      input: sql,
      stdio: ["pipe", "pipe", "pipe"],
    });
    return;
  }
  execSync(`psql "${e2eDbUrl}" -v ON_ERROR_STOP=1`, {
    input: sql,
    stdio: ["pipe", "pipe", "pipe"],
  });
}

test.describe("E2E Fase 4: Keuangan Inti, Approval, Lampiran Privat & Neraca Saldo", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    const [sa, ben, ket, ed] = await Promise.all([
      createE2eActorWithSession({
        username: saUsername,
        name: "E2E Finance SA",
        roleCode: "SUPER_ADMIN",
        password: userPass,
        reauthMinutesAgo: 10,
      }),
      createE2eActorWithSession({
        username: bendaharaUsername,
        name: "E2E Finance Bendahara",
        roleCode: "BENDAHARA",
        password: userPass,
      }),
      createE2eActorWithSession({
        username: ketuaUsername,
        name: "E2E Finance Ketua",
        roleCode: "KETUA",
        password: userPass,
        reauthMinutesAgo: 10,
      }),
      createE2eActorWithSession({
        username: editorUsername,
        name: "E2E Finance Editor",
        roleCode: "EDITOR_KONTEN",
        password: userPass,
      }),
    ]);

    saToken = sa.token;
    saSecret = sa.rawTotpSecret;
    bendaharaToken = ben.token;
    ketuaToken = ket.token;
    ketuaSecret = ket.rawTotpSecret;
    editorToken = ed.token;

    // Tambahkan kebijakan approval sementara (EXPENSE >= 1.000.000 butuh KETUA)
    if (isProdE2eTarget) {
      execSync(
        `docker exec -i yayasan_postgres_prod psql -U postgres -d yayasan_db -c "INSERT INTO approval_policies (id, name, applies_to, min_amount, required_role_id, steps_required, forbid_self_approval, priority, is_active) SELECT gen_random_uuid(), 'E2E Policy ${suffix}', 'EXPENSE', 1000000, r.id, 1, true, 500, true FROM roles r WHERE r.code = 'KETUA';"`,
        { stdio: "pipe" }
      );
    } else {
      const ketuaRole = await prisma.role.findUniqueOrThrow({ where: { code: "KETUA" } });
      const p = await prisma.approvalPolicy.create({
        data: {
          name: `E2E Policy ${suffix}`,
          appliesTo: "EXPENSE",
          minAmount: 1000000n,
          requiredRoleId: ketuaRole.id,
          stepsRequired: 1,
          forbidSelfApproval: true,
          priority: 500,
          isActive: true,
        },
      });
      createdPolicyId = p.id;
    }
  });

  test.afterAll(async () => {
    const usernames = [saUsername, bendaharaUsername, ketuaUsername, editorUsername];
    const quoted = usernames.map((u) => `'${u}'`).join(",");
    const cleanupSql = `
      BEGIN;
      ALTER TABLE "approval_actions" DISABLE TRIGGER ALL;
      ALTER TABLE "financial_transactions" DISABLE TRIGGER ALL;
      ALTER TABLE "transaction_attachments" DISABLE TRIGGER ALL;
      ALTER TABLE "journal_entries" DISABLE TRIGGER ALL;
      ALTER TABLE "journal_lines" DISABLE TRIGGER ALL;
      DELETE FROM period_status_log WHERE performed_by IN (SELECT id FROM users WHERE username IN (${quoted}));
      DELETE FROM approval_actions WHERE actor_user_id IN (SELECT id FROM users WHERE username IN (${quoted})) OR request_id IN (SELECT id FROM approval_requests WHERE requested_by IN (SELECT id FROM users WHERE username IN (${quoted})));
      DELETE FROM approval_requests WHERE requested_by IN (SELECT id FROM users WHERE username IN (${quoted}));
      DELETE FROM transaction_attachments WHERE transaction_id IN (SELECT id FROM financial_transactions WHERE created_by IN (SELECT id FROM users WHERE username IN (${quoted})));
      DELETE FROM financial_transactions WHERE created_by IN (SELECT id FROM users WHERE username IN (${quoted}));
      DELETE FROM journal_lines WHERE entry_id IN (SELECT id FROM journal_entries WHERE created_by IN (SELECT id FROM users WHERE username IN (${quoted})));
      UPDATE journal_entries SET reverses_entry_id = NULL WHERE created_by IN (SELECT id FROM users WHERE username IN (${quoted}));
      DELETE FROM journal_entries WHERE created_by IN (SELECT id FROM users WHERE username IN (${quoted}));
      DELETE FROM approval_policies WHERE name = 'E2E Policy ${suffix}';
      DELETE FROM media_assets WHERE uploaded_by IN (SELECT id FROM users WHERE username IN (${quoted}));
      UPDATE accounting_periods SET status = 'OPEN', closed_at = NULL, closed_by = NULL WHERE period_no = 2;
      UPDATE app_settings SET value = '{"validated":false,"note":"Bagan akun contoh, belum divalidasi akuntan"}'::jsonb, updated_by = (SELECT id FROM users WHERE username = 'admin' LIMIT 1) WHERE key = 'coa_validated';
      UPDATE number_sequences SET next_value = 1 WHERE scope IN ('JOURNAL', 'TRANSACTION') AND year = 2026;
      ALTER TABLE "journal_lines" ENABLE TRIGGER ALL;
      ALTER TABLE "journal_entries" ENABLE TRIGGER ALL;
      ALTER TABLE "transaction_attachments" ENABLE TRIGGER ALL;
      ALTER TABLE "financial_transactions" ENABLE TRIGGER ALL;
      ALTER TABLE "approval_actions" ENABLE TRIGGER ALL;
      COMMIT;
    `;
    try {
      if (isProdE2eTarget) {
        runDbSql(cleanupSql);
      } else {
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "approval_actions" DISABLE TRIGGER ALL;`
        );
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "financial_transactions" DISABLE TRIGGER ALL;`
        );
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "transaction_attachments" DISABLE TRIGGER ALL;`
        );
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "journal_entries" DISABLE TRIGGER ALL;`
        );
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "journal_lines" DISABLE TRIGGER ALL;`
        );

        const users = await prisma.user.findMany({
          where: { username: { in: usernames } },
          select: { id: true },
        });
        const uids = users.map((u) => u.id);
        await prisma.periodStatusLog.deleteMany({ where: { performedBy: { in: uids } } });
        const reqs = await prisma.approvalRequest.findMany({
          where: { requestedBy: { in: uids } },
          select: { id: true },
        });
        const rids = reqs.map((r) => r.id);
        await prisma.approvalAction.deleteMany({
          where: { OR: [{ actorUserId: { in: uids } }, { requestId: { in: rids } }] },
        });
        await prisma.approvalRequest.deleteMany({ where: { id: { in: rids } } });
        const txns = await prisma.financialTransaction.findMany({
          where: { createdBy: { in: uids } },
          select: { id: true },
        });
        const tids = txns.map((t) => t.id);
        if (tids.length > 0) {
          await prisma.transactionAttachment.deleteMany({
            where: { transactionId: { in: tids } },
          });
          await prisma.financialTransaction.deleteMany({ where: { id: { in: tids } } });
        }
        await prisma.journalLine.deleteMany({
          where: { entry: { createdBy: { in: uids } } },
        });
        await prisma.journalEntry.updateMany({
          where: { createdBy: { in: uids } },
          data: { reversesEntryId: null },
        });
        await prisma.journalEntry.deleteMany({ where: { createdBy: { in: uids } } });
        if (createdPolicyId) {
          await prisma.approvalPolicy.deleteMany({ where: { id: createdPolicyId } });
        }
        await prisma.mediaAsset.deleteMany({ where: { uploadedBy: { in: uids } } });
        await prisma.accountingPeriod.updateMany({
          where: { periodNo: 2 },
          data: { status: "OPEN", closedAt: null, closedBy: null },
        });
        const adminUser = await prisma.user.findFirstOrThrow({
          where: { username: "admin", deletedAt: null },
          select: { id: true },
        });
        await prisma.appSetting.upsert({
          where: { key: "coa_validated" },
          update: {
            value: {
              validated: false,
              note: "Bagan akun contoh, belum divalidasi akuntan",
            },
            updatedBy: adminUser.id,
          },
          create: {
            key: "coa_validated",
            value: {
              validated: false,
              note: "Bagan akun contoh, belum divalidasi akuntan",
            },
            updatedBy: adminUser.id,
          },
        });
        await prisma.numberSequence.updateMany({
          where: { scope: { in: ["JOURNAL", "TRANSACTION"] }, year: 2026 },
          data: { nextValue: 1n },
        });
      }
    } finally {
      if (!isProdE2eTarget) {
        await prisma.$executeRawUnsafe(`ALTER TABLE "journal_lines" ENABLE TRIGGER ALL;`);
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "journal_entries" ENABLE TRIGGER ALL;`
        );
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "transaction_attachments" ENABLE TRIGGER ALL;`
        );
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "financial_transactions" ENABLE TRIGGER ALL;`
        );
        await prisma.$executeRawUnsafe(
          `ALTER TABLE "approval_actions" ENABLE TRIGGER ALL;`
        );
      }
    }

    await cleanupE2eUsersByUsernames(usernames);
    await prisma.$disconnect();
  });

  test("1. Banner COA DRAFT tampil & hanya Super Admin bisa validasi; Editor ditolak RBAC", async ({
    browser,
  }) => {
    const benCtx = await browser.newContext();
    await benCtx.addCookies(buildCookie(bendaharaToken));
    const page = await benCtx.newPage();

    const cspErrors: string[] = [];
    page.on("console", (m) => {
      if (
        m.type() === "error" &&
        m.text().toLowerCase().includes("content security policy")
      ) {
        cspErrors.push(m.text());
      }
    });

    await page.goto("/admin/keuangan/akun");
    await expect(
      page.getByText("Bagan akun contoh, belum divalidasi akuntan")
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Tandai Tervalidasi Akuntan" })
    ).toHaveCount(0);
    await benCtx.close();

    // Super Admin menvalidasi bagan akun (dengan banner awal terlihat)
    const saCtx = await browser.newContext();
    await saCtx.addCookies(buildCookie(saToken));
    const saPage = await saCtx.newPage();
    await saPage.goto("/admin/keuangan/akun");
    await saPage.getByRole("button", { name: "Tandai Tervalidasi Akuntan" }).click();
    await expect(saPage.getByLabel("Kata Sandi Anda")).toBeVisible();
    await saPage.getByLabel("Kata Sandi Anda").fill(userPass);
    await saPage
      .getByLabel("Kode 2FA TOTP (6 digit)")
      .fill(calculateTotpCode(saSecret, buildStep()));
    await saPage.getByRole("button", { name: "Verifikasi & Lanjutkan" }).click();
    await expect(saPage.getByText(/Bagan Akun Tervalidasi Akuntan/i)).toBeVisible();
    await saCtx.close();

    // Editor tanpa izin finance.view ditolak 403
    const edCtx = await browser.newContext();
    await edCtx.addCookies(buildCookie(editorToken));
    const res = await edCtx.request.get("/admin/keuangan/transaksi");
    expect(res.status()).toBe(403);
    await edCtx.close();
    expect(cspErrors).toEqual([]);
  });

  test("2. Transaksi pengeluaran -> upload bukti privat (403 non-izin) -> Approval Ketua -> Post -> Buku Besar & Neraca Saldo seimbang -> Void", async ({
    browser,
  }) => {
    // 2a. Bendahara membuat transaksi pengeluaran Rp 1.250.000
    const benCtx = await browser.newContext();
    await benCtx.addCookies(buildCookie(bendaharaToken));
    const benPage = await benCtx.newPage();
    await benPage.goto("/admin/keuangan/transaksi");
    await benPage.getByRole("button", { name: "Catat Transaksi" }).click();

    await benPage.getByLabel("Jenis Transaksi").selectOption("EXPENSE");
    await benPage.getByLabel("Tanggal").fill("2026-01-15");
    await benPage.getByLabel("Nominal (Rp)").fill("1250000");
    const catSelect = benPage.getByLabel("Kategori Transaksi");
    const catOpt = await catSelect
      .locator("option", { hasText: "5-2100" })
      .first()
      .getAttribute("value");
    await catSelect.selectOption(catOpt ?? "");
    await benPage
      .getByPlaceholder("Misal: Pembelian perlengkapan sekolah santunan")
      .fill(`E2E Pengeluaran Uji ${suffix}`);
    await benPage.getByRole("button", { name: "Simpan Draf" }).click();

    const row = benPage.locator("tr", { hasText: `E2E Pengeluaran Uji ${suffix}` });
    await expect(row).toBeVisible();
    await row.getByRole("link", { name: "Kelola Detail" }).click();
    await benPage.waitForURL(/\/admin\/keuangan\/transaksi\/[0-9a-f-]+$/);
    createdTxnId = benPage.url().split("/").pop() ?? "";

    // Upload lampiran privat PNG asli (sharp)
    const pngBuffer = await sharp({
      create: {
        width: 24,
        height: 24,
        channels: 3,
        background: { r: 22, g: 101, b: 52 },
      },
    })
      .png()
      .toBuffer();
    await benPage.locator('input[type="file"]').setInputFiles({
      name: "kuitansi-uji.png",
      mimeType: "image/png",
      buffer: pngBuffer,
    });
    await benPage.getByPlaceholder("Misal: Foto struk transfer").fill("Struk E2E");
    await benPage.getByRole("button", { name: "Unggah Bukti" }).click();
    const attLink = benPage.getByRole("link", { name: "kuitansi-uji.png" });
    await expect(attLink).toBeVisible();
    const attHref = (await attLink.getAttribute("href")) ?? "";
    createdAssetId = attHref.split("/").pop() ?? "";

    // Cek akses lampiran privat: Bendahara 200 (nosniff), publik /uploads tidak bocor, Editor 403
    const benAttRes = await benCtx.request.get(attHref);
    expect(benAttRes.status()).toBe(200);
    expect(benAttRes.headers()["x-content-type-options"]).toBe("nosniff");

    if (!isProdE2eTarget && createdAssetId) {
      const m = await prisma.mediaAsset.findUnique({ where: { id: createdAssetId } });
      createdAssetKey = m?.storageKey ?? "";
      if (createdAssetKey) {
        const leakRes = await benCtx.request.get(`/uploads/${createdAssetKey}`);
        expect(leakRes.status()).toBe(404);
      }
    }

    const edCtx = await browser.newContext();
    await edCtx.addCookies(buildCookie(editorToken));
    const edAttRes = await edCtx.request.get(attHref);
    expect(edAttRes.status()).toBe(403);
    await edCtx.close();

    // Bendahara ajukan approval (otomatis PENDING_APPROVAL karena kebijakan >= 1 jt)
    await benPage.getByRole("button", { name: "Ajukan / Post" }).click();
    await expect(benPage.getByText("PENDING_APPROVAL", { exact: true })).toBeVisible();
    await benCtx.close();

    // 2b. Ketua menyetujui pengajuan
    const ketCtx = await browser.newContext();
    await ketCtx.addCookies(buildCookie(ketuaToken));
    const ketPage = await ketCtx.newPage();
    await ketPage.goto(`/admin/keuangan/transaksi/${createdTxnId}`);
    await ketPage.getByRole("button", { name: "Setujui" }).click();
    await expect(ketPage.getByText("APPROVED", { exact: true })).toBeVisible();

    // 2c. Ketua/Bendahara memposting transaksi APPROVED -> POSTED
    await ketPage.getByRole("button", { name: "Post ke Buku Besar" }).click();
    await expect(ketPage.getByText("POSTED", { exact: true })).toBeVisible();
    await expect(ketPage.getByText(/TRX-2026-/).first()).toBeVisible();

    // Verifikasi Buku Besar & Neraca Saldo seimbang
    await ketPage.goto("/admin/keuangan/neraca-saldo");
    await expect(ketPage.getByText(/Seimbang/i).first()).toBeVisible();
    await expect(ketPage.getByText("1-1100").first()).toBeVisible();

    // 2d. Ketua membatalkan (VOID) dengan re-autentikasi TOTP
    await ketPage.goto(`/admin/keuangan/transaksi/${createdTxnId}`);
    await ketPage.getByRole("button", { name: "Batalkan (VOID)" }).click();
    await ketPage
      .getByPlaceholder("Tuliskan alasan pembatalan minimal 5 karakter...")
      .fill("Uji void E2E Fase 4");
    await ketPage.getByRole("button", { name: "Konfirmasi Void" }).click();

    await expect(ketPage.getByLabel("Kata Sandi Anda")).toBeVisible();
    await ketPage.getByLabel("Kata Sandi Anda").fill(userPass);
    await ketPage
      .getByLabel("Kode 2FA TOTP (6 digit)")
      .fill(calculateTotpCode(ketuaSecret, buildStep()));
    await ketPage.getByRole("button", { name: "Verifikasi & Lanjutkan" }).click();
    await expect(ketPage.getByText(/Transaksi dibatalkan \(VOID\)/i)).toBeVisible();
    await ketCtx.close();
  });

  test("3. Menutup periode Februari 2026 menolak posting ke periode CLOSED", async ({
    browser,
  }) => {
    const ketCtx = await browser.newContext();
    await ketCtx.addCookies(buildCookie(ketuaToken));
    const page = await ketCtx.newPage();

    await page.goto("/admin/keuangan/periode");
    const closeBtn = page.getByRole("button", { name: "Tutup" });
    const febCard = page
      .locator("div")
      .filter({ hasText: "Periode 02" })
      .filter({ hasText: "2026-02-01" })
      .filter({ has: closeBtn })
      .last();
    await febCard.getByRole("button", { name: "Tutup" }).click();
    const reauthPw = page.getByLabel("Kata Sandi Anda");
    if (await reauthPw.isVisible({ timeout: 1500 }).catch(() => false)) {
      await reauthPw.fill(userPass);
      await page
        .getByLabel("Kode 2FA TOTP (6 digit)")
        .fill(calculateTotpCode(ketuaSecret, buildStep()));
      await page.getByRole("button", { name: "Verifikasi & Lanjutkan" }).click();
    }
    await expect(page.getByText(/Periode berhasil ditutup \(CLOSED\)/i)).toBeVisible();
    await ketCtx.close();

    // Coba buat transaksi ke tanggal 2026-02-15 -> ditolak karena periode CLOSED
    const benCtx2 = await browser.newContext();
    await benCtx2.addCookies(buildCookie(bendaharaToken));
    const benPage2 = await benCtx2.newPage();
    await benPage2.goto("/admin/keuangan/transaksi");
    await benPage2.getByRole("button", { name: "Catat Transaksi" }).click();
    await benPage2.getByLabel("Tanggal").fill("2026-02-15");
    await benPage2.getByLabel("Nominal (Rp)").fill("50000");
    const catSelect = benPage2.getByLabel("Kategori Transaksi");
    const incOpt = await catSelect
      .locator("option", { hasText: "4-1100" })
      .first()
      .getAttribute("value");
    await catSelect.selectOption(incOpt ?? "");
    await benPage2
      .getByPlaceholder("Misal: Pembelian perlengkapan sekolah santunan")
      .fill(`E2E Periode Closed ${suffix}`);
    await benPage2.getByRole("button", { name: "Simpan Draf" }).click();

    const closedRow = benPage2.locator("tr", { hasText: `E2E Periode Closed ${suffix}` });
    await closedRow.getByRole("link", { name: "Kelola Detail" }).click();
    await benPage2.waitForURL(/\/admin\/keuangan\/transaksi\/[0-9a-f-]+$/);
    await benPage2.getByRole("button", { name: "Ajukan / Post" }).click();
    await expect(benPage2.getByText(/CLOSED/i)).toBeVisible();
    await benCtx2.close();
  });
});

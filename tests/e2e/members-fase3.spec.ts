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
const saUsername = `e2e_mem_sa_${suffix}`;
const bendaharaUsername = `e2e_mem_ben_${suffix}`;
const editorUsername = `e2e_mem_ed_${suffix}`;
const targetUsername = `e2e_mem_usr_${suffix}`;
const userPass = "KunciAman#2026@YayasanPurwakarta";

let saToken = "";
let saUserId = "";
let saSecret: Buffer = Buffer.alloc(0);
let bendaharaToken = "";
let editorToken = "";
let targetUserId = "";
let targetToken = "";

const sampleNik = `321401050590${String(suffix).slice(-4)}`;
const importedNik = `321401060691${String(suffix).slice(-4)}`;
let createdMemberNo = "";
let createdMemberId = "";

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

function runProdSql(sql: string): void {
  execSync("docker exec -i yayasan_postgres_prod psql -U postgres -d yayasan_db", {
    input: sql,
    stdio: ["pipe", "pipe", "pipe"],
  });
}

test.describe("E2E Fase 3: Manajemen Anggota, Enkripsi NIK, Foto Privat, KTA & CSV", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    const sa = await createE2eActorWithSession({
      username: saUsername,
      name: "E2E Member SA",
      roleCode: "SUPER_ADMIN",
      password: userPass,
      reauthMinutesAgo: 10,
    });
    saToken = sa.token;
    saUserId = sa.userId;
    saSecret = sa.rawTotpSecret;

    const ben = await createE2eActorWithSession({
      username: bendaharaUsername,
      name: "E2E Member Bendahara",
      roleCode: "BENDAHARA",
      password: userPass,
    });
    bendaharaToken = ben.token;

    const ed = await createE2eActorWithSession({
      username: editorUsername,
      name: "E2E Member Editor",
      roleCode: "EDITOR_KONTEN",
      password: userPass,
    });
    editorToken = ed.token;

    const target = await createE2eActorWithSession({
      username: targetUsername,
      name: "E2E Target Linked User",
      roleCode: "SEKRETARIS",
      password: userPass,
      reauthMinutesAgo: 10,
    });
    targetUserId = target.userId;
    targetToken = target.token;
  });

  test.afterAll(async () => {
    if (isProdE2eTarget) {
      runProdSql(`
        UPDATE users SET member_id = NULL WHERE username IN ('${saUsername}','${bendaharaUsername}','${editorUsername}','${targetUsername}');
        DELETE FROM member_import_batches WHERE created_by = '${saUserId}';
        DELETE FROM member_position_history WHERE member_id IN (SELECT id FROM members WHERE full_name LIKE '%E2E_${suffix}%');
        DELETE FROM members WHERE full_name LIKE '%E2E_${suffix}%';
        DELETE FROM audit_logs WHERE actor_user_id = '${saUserId}';
        DELETE FROM media_assets WHERE uploaded_by = '${saUserId}';
      `);
    } else {
      await prisma.user.updateMany({
        where: {
          username: {
            in: [saUsername, bendaharaUsername, editorUsername, targetUsername],
          },
        },
        data: { memberId: null },
      });
      const members = await prisma.member.findMany({
        where: { fullName: { contains: `E2E_${suffix}` } },
        select: { id: true, photoAssetId: true, ktaPhotoAssetId: true },
      });
      const memberIds = members.map((m) => m.id);
      if (memberIds.length > 0) {
        await prisma.memberPositionHistory.deleteMany({
          where: { memberId: { in: memberIds } },
        });
        await prisma.member.deleteMany({ where: { id: { in: memberIds } } });
      }
      await prisma.memberImportBatch.deleteMany({ where: { createdBy: saUserId } });
      await prisma.mediaAsset.deleteMany({ where: { uploadedBy: saUserId } });
      await prisma.auditLog.deleteMany({ where: { actorUserId: saUserId } });
    }
    await cleanupE2eUsersByUsernames([
      saUsername,
      bendaharaUsername,
      editorUsername,
      targetUsername,
    ]);
    await prisma.$disconnect();
  });

  test("1. Tambah anggota, NIK tersamar di tabel & URL bersih, lalu lihat NIK via re-autentikasi 2FA", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    await context.addCookies(buildCookie(saToken));
    const page = await context.newPage();

    await page.goto("/admin/anggota");
    await expect(page.getByText(/Data Anggota Yayasan/i)).toBeVisible();

    await page.getByRole("link", { name: /Tambah Anggota/i }).click();
    await expect(page).toHaveURL(/\/admin\/anggota\/tambah/);
    const memberName = `Anggota Uji E2E_${suffix}`;
    await page.getByLabel(/Nama Lengkap/i).fill(memberName);
    await page.getByLabel(/NIK \(16 Digit, Opsional\)/i).fill(sampleNik);
    await page.getByLabel(/Tanggal Bergabung/i).fill("2026-01-15");
    await page.getByRole("button", { name: /Simpan Anggota/i }).click();

    await expect(page.locator("table").getByText(memberName)).toBeVisible({
      timeout: 10000,
    });
    const expectedMask = `************${sampleNik.slice(-4)}`;
    await expect(page.getByText(expectedMask)).toBeVisible();
    expect(await page.content()).not.toContain(sampleNik);

    const row = page.locator("tr", { hasText: memberName });
    createdMemberNo = (await row.locator("p.font-mono").textContent())?.trim() || "";
    expect(createdMemberNo).toMatch(/^ANG-\d{5}$/);

    await row.getByRole("link", { name: memberName }).click();
    await expect(page).toHaveURL(/\/admin\/anggota\/[0-9a-f-]{36}/);
    createdMemberId = page.url().split("/").pop() || "";

    await page.getByRole("button", { name: /Lihat NIK Penuh/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByLabel(/Kata Sandi Anda/i).fill(userPass);
    const step = BigInt(Math.floor(Date.now() / 1000 / 30));
    await page.getByLabel(/Kode 2FA TOTP/i).fill(calculateTotpCode(saSecret, step));
    await page.getByRole("button", { name: /Verifikasi & Lanjutkan/i }).click();

    await expect(page.getByText(sampleNik)).toBeVisible({ timeout: 10000 });
    await context.close();
  });

  test("2. Unggah foto privat (/admin/media ditolak tanpa izin), tandai KTA terbit & tolak tumpang tindih jabatan", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    await context.addCookies(buildCookie(saToken));
    const page = await context.newPage();

    await page.goto(`/admin/anggota/${createdMemberId}`);
    const pngBuf = await sharp({
      create: {
        width: 40,
        height: 40,
        channels: 4,
        background: { r: 20, g: 110, b: 70, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const photoInput = page.locator('input[type="file"]').first();
    await photoInput.setInputFiles({
      name: "pasfoto.png",
      mimeType: "image/png",
      buffer: pngBuf,
    });
    await expect(page.getByText(/Foto anggota tersimpan/i)).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByText(/Tersimpan \(PRIVATE\)/i)).toBeVisible({
      timeout: 10000,
    });

    const photoLocator = page.locator('img[alt="Foto anggota privat"]');
    await expect(photoLocator).toBeVisible();
    const photoSrc = await photoLocator.getAttribute("src");
    expect(photoSrc).toMatch(/^\/admin\/media\/[0-9a-f-]{36}$/);

    // Verifikasi BENDAHARA (tanpa media.view & members.export) ditolak 403
    const benCtx = await browser.newContext();
    await benCtx.addCookies(buildCookie(bendaharaToken));
    const deniedMedia = await benCtx.request.get(photoSrc!);
    expect(deniedMedia.status()).toBe(403);
    const deniedExport = await benCtx.request.get("/admin/anggota/ekspor");
    expect(deniedExport.status()).toBe(403);
    await benCtx.close();

    // Verifikasi EDITOR_KONTEN (tanpa members.view) ditolak 403 dari /admin/anggota
    const edCtx = await browser.newContext();
    await edCtx.addCookies(buildCookie(editorToken));
    const deniedMembers = await edCtx.request.get("/admin/anggota");
    expect(deniedMembers.status()).toBe(403);
    await edCtx.close();

    // Tandai KTA sudah dibuat
    await page.getByLabel(/Nomor KTA/i).fill(`KTA-E2E-${suffix}`);
    await page.getByRole("button", { name: /Tandai KTA Sudah Dibuat/i }).click();
    await expect(page.getByText(/KTA Sudah Terbit/i)).toBeVisible({ timeout: 10000 });

    // Riwayat jabatan tumpang tindih ditolak
    await page.getByRole("button", { name: /Tambah Jabatan/i }).click();
    await expect(page.getByText(/Periode jabatan berhasil ditambahkan/i)).toBeVisible({
      timeout: 10000,
    });
    await page.getByRole("button", { name: /Tambah Jabatan/i }).click();
    await expect(page.getByText(/bertabrakan dengan riwayat jabatan/i)).toBeVisible({
      timeout: 10000,
    });
    await context.close();
  });

  test("3. Impor CSV, Ekspor CSV (formula aman & mask NIK), dan Halaman Cetak", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    await context.addCookies(buildCookie(saToken));
    const page = await context.newPage();

    await page.goto("/admin/anggota/impor");
    const csvContent = [
      "full_name,gender,birth_place,birth_date,nik,address,phone,email,joined_on,kta_no,notes",
      `"=SUM(1,2) E2E_${suffix}",L,Purwakarta,1992-03-04,${importedNik},Bongas,0812000111,,2026-03-01,,Valid`,
      `Duplikat E2E_${suffix},P,,,,${sampleNik},,,,2026-03-02,,Duplikat NIK`,
    ].join("\n");

    await page.getByLabel(/Pilih berkas CSV anggota/i).setInputFiles({
      name: "impor-e2e.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csvContent, "utf8"),
    });

    await expect(page.getByText(/Siap Impor/i)).toBeVisible({ timeout: 10000 });
    await page.getByRole("button", { name: /Konfirmasi Impor 1 Anggota/i }).click();
    await expect(page.getByText(/Impor selesai/i)).toBeVisible({ timeout: 10000 });

    const maskedRes = await context.request.get(
      `/admin/anggota/ekspor?search=E2E_${suffix}`
    );
    expect(maskedRes.status()).toBe(200);
    const maskedBody = await maskedRes.text();
    expect(maskedBody).toContain(`'=SUM(1,2) E2E_${suffix}`);
    expect(maskedBody).not.toContain(importedNik);
    expect(maskedBody).toContain(`************${importedNik.slice(-4)}`);

    const fullRes = await context.request.get(
      `/admin/anggota/ekspor?search=E2E_${suffix}&includeNik=true`
    );
    expect(fullRes.status()).toBe(200);
    const fullBody = await fullRes.text();
    expect(fullBody).toContain(importedNik);

    // Sesi SEKRETARIS dengan re-autentikasi kedaluwarsa ditolak saat ekspor + NIK
    const staleCtx = await browser.newContext();
    await staleCtx.addCookies(buildCookie(targetToken));
    const staleRes = await staleCtx.request.get(
      `/admin/anggota/ekspor?search=E2E_${suffix}&includeNik=true`
    );
    expect(staleRes.status()).toBe(403);
    await staleCtx.close();

    await page.goto(`/admin/anggota/cetak?search=E2E_${suffix}`);
    await expect(page.getByText(/Daftar Anggota Yayasan Nurjaman/i)).toBeVisible();
    await expect(
      page.getByText(`************${sampleNik.slice(-4)}`).first()
    ).toBeVisible();
    expect(await page.content()).not.toContain(sampleNik);

    // Tautkan User <-> Member di detail pengguna
    await page.goto(`/admin/pengguna/${targetUserId}`);
    await page.getByRole("combobox", { name: /Pilih anggota untuk ditautkan/i }).click();
    await page.getByRole("option", { name: new RegExp(createdMemberNo) }).click();
    await page.getByRole("button", { name: /Tautkan Anggota/i }).click();
    await expect(page.getByText(/Akun pengguna berhasil ditautkan/i)).toBeVisible({
      timeout: 10000,
    });

    await context.close();
  });
});

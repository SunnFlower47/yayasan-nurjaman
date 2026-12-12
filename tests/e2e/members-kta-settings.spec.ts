import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import {
  AUTH_COOKIE_NAME_DEV,
  AUTH_COOKIE_NAME_PROD,
} from "../../src/modules/auth/constants";
import { KTA_NUMBER_FORMAT_KEY } from "../../src/modules/settings/schemas/kta-format.schema";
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
const saUsername = `e2e_kta_sa_${suffix}`;
const editorUsername = `e2e_kta_ed_${suffix}`;
const userPass = "KunciAman#2026@YayasanPurwakarta";

let saToken = "";
let editorToken = "";
let originalSettingValue: unknown = null;
let originalSettingUpdatedBy: string | null = null;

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

test.describe("E2E Tambah Anggota (Jabatan + KTA) & Pengaturan Format KTA", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    const existingSetting = await prisma.appSetting.findUnique({
      where: { key: KTA_NUMBER_FORMAT_KEY },
      select: { value: true, updatedBy: true },
    });
    originalSettingValue = existingSetting?.value ?? null;
    originalSettingUpdatedBy = existingSetting?.updatedBy ?? null;

    const sa = await createE2eActorWithSession({
      username: saUsername,
      name: "E2E KTA SA",
      roleCode: "SUPER_ADMIN",
      password: userPass,
      reauthMinutesAgo: 10,
    });
    saToken = sa.token;

    const ed = await createE2eActorWithSession({
      username: editorUsername,
      name: "E2E KTA Editor",
      roleCode: "EDITOR_KONTEN",
      password: userPass,
    });
    editorToken = ed.token;
  });

  test.afterAll(async () => {
    const testMembers = await prisma.member.findMany({
      where: { fullName: { contains: `KtaFlow_${suffix}` } },
      select: { id: true },
    });
    const memberIds = testMembers.map((m) => m.id);
    if (memberIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { entityId: { in: memberIds } } });
      await prisma.memberPositionHistory.deleteMany({
        where: { memberId: { in: memberIds } },
      });
      await prisma.member.deleteMany({ where: { id: { in: memberIds } } });
    }
    if (originalSettingValue !== null && originalSettingUpdatedBy !== null) {
      await prisma.appSetting.updateMany({
        where: { key: KTA_NUMBER_FORMAT_KEY },
        data: {
          value: originalSettingValue as object,
          updatedBy: originalSettingUpdatedBy,
        },
      });
    } else {
      await prisma.appSetting.deleteMany({
        where: { key: KTA_NUMBER_FORMAT_KEY },
      });
    }
    await prisma.auditLog.deleteMany({ where: { entityId: KTA_NUMBER_FORMAT_KEY } });
    await cleanupE2eUsersByUsernames([saUsername, editorUsername]);
    await prisma.$disconnect();
  });

  test("1. Pengaturan format KTA dan kontrol akses /admin/pengaturan", async ({
    browser,
  }) => {
    const anonCtx = await browser.newContext();
    const anonRes = await anonCtx.request.get("/admin/pengaturan", {
      maxRedirects: 0,
    });
    expect(anonRes.status()).toBe(307);
    await anonCtx.close();

    // EDITOR_KONTEN memiliki settings.view (read-only) namun tidak memiliki settings.manage
    const roCtx = await browser.newContext();
    await roCtx.addCookies(buildCookie(editorToken));
    const roPage = await roCtx.newPage();
    await roPage.goto("/admin/pengaturan");
    await expect(
      roPage.getByRole("heading", { name: /Pengaturan Sistem/i })
    ).toBeVisible();
    await expect(
      roPage.getByRole("button", { name: /Simpan Pengaturan Format KTA/i })
    ).toHaveCount(0);
    await roCtx.close();

    const ctx = await browser.newContext();
    await ctx.addCookies(buildCookie(saToken));
    const page = await ctx.newPage();

    await page.goto("/admin/pengaturan");
    await expect(page.getByRole("heading", { name: /Pengaturan Sistem/i })).toBeVisible();

    await page.locator('input[name="template"]').fill("{PREFIX}{YYYY}-{SEQ}");
    await page.locator('input[name="prefix"]').fill("YNBP-");
    await page.locator('input[name="padLength"]').fill("4");
    await expect(page.getByText(/YNBP-\d{4}-\d{4}/)).toBeVisible();

    await page.getByRole("button", { name: /Simpan Pengaturan Format KTA/i }).click();
    await expect(
      page.getByText(/Format nomor KTA otomatis berhasil disimpan/i)
    ).toBeVisible({ timeout: 10000 });
    await ctx.close();
  });

  test("2. Tambah anggota pilih jabatan (KTA kosong -> auto saat terbit) & KTA manual", async ({
    browser,
  }) => {
    const ctx = await browser.newContext();
    await ctx.addCookies(buildCookie(saToken));
    const page = await ctx.newPage();

    await page.goto("/admin/anggota");
    await page.getByRole("link", { name: /Tambah Anggota/i }).click();

    const autoName = `Anggota Auto KtaFlow_${suffix}`;
    await page.locator('input[name="fullName"]').fill(autoName);
    await page.locator('input[name="birthPlace"]').fill("Purwakarta");
    await page.getByRole("combobox", { name: /Jabatan Awal/i }).click();
    await page
      .getByRole("option", { name: /Sekretaris/i })
      .first()
      .click();
    await page.locator('input[name="decreeRef"]').fill(`SK-E2E-${suffix}`);
    await page.getByRole("button", { name: /Simpan Anggota/i }).click();

    const autoRow = page.locator("tr", { hasText: autoName });
    await expect(autoRow).toBeVisible({ timeout: 10000 });
    await expect(autoRow.getByText(/Sekretaris/i)).toBeVisible();
    await expect(autoRow.getByText(/Belum Dibuat/i)).toBeVisible();

    await autoRow.getByRole("link", { name: autoName }).click();
    await expect(page).toHaveURL(/\/admin\/anggota\//);

    // Alur siklus KTA: Sedang Dibuat -> Selesai (Belum Diambil) -> Terbit (nomor otomatis konsisten)
    await page.getByRole("button", { name: /Tandai Sedang Dibuat/i }).click();
    await expect(page.getByText(/KTA Sedang Diproses/i)).toBeVisible({ timeout: 10000 });

    await page.getByRole("button", { name: /Selesai \(Belum Diambil\)/i }).click();
    await expect(page.getByText(/KTA Selesai \(Belum Diambil\)/i)).toBeVisible({
      timeout: 10000,
    });
    const ktaRegex = new RegExp(`^YNBP-${new Date().getUTCFullYear()}-\\d{4}$`);
    await expect(page.getByLabel("Nomor KTA")).toHaveValue(ktaRegex);
    const allocatedNo = await page.getByLabel("Nomor KTA").inputValue();

    await page.getByRole("button", { name: /Tandai KTA Sudah Dibuat/i }).click();
    await expect(page.getByText(/KTA Sudah Terbit/i)).toBeVisible({ timeout: 10000 });
    await expect(page.getByLabel("Nomor KTA")).toHaveValue(allocatedNo);

    // Anggota kedua dengan KTA diisi manual langsung saat tambah anggota
    await page.goto("/admin/anggota");
    await page.getByRole("link", { name: /Tambah Anggota/i }).click();

    const manualName = `Anggota Manual KtaFlow_${suffix}`;
    const manualKtaNo = `MNL-${suffix}`;
    await page.locator('input[name="fullName"]').fill(manualName);
    await page.getByRole("combobox", { name: /Jabatan Awal/i }).click();
    await page
      .getByRole("option", { name: /Sekretaris/i })
      .first()
      .click();
    await page.locator('input[name="ktaNo"]').fill(manualKtaNo);
    await page.getByRole("button", { name: /Simpan Anggota/i }).click();

    const manualRow = page.locator("tr", { hasText: manualName });
    await expect(manualRow).toBeVisible({ timeout: 10000 });
    await expect(manualRow.getByText(`Terbit (${manualKtaNo})`)).toBeVisible();

    await manualRow.getByRole("link", { name: manualName }).click();
    await expect(page.getByLabel("Nomor KTA")).toHaveValue(manualKtaNo);

    await ctx.close();
  });
});

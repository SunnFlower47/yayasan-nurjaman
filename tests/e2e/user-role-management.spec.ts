import { test, expect, type Page } from "@playwright/test";
import { calculateTotpCode, decodeBase32 } from "../../src/modules/auth/helpers/totp";
import {
  AUTH_COOKIE_NAME_DEV,
  AUTH_COOKIE_NAME_PROD,
} from "../../src/modules/auth/constants";
import {
  cleanupE2eUsersByUsernames,
  createE2eActorWithSession,
  isProdE2eTarget,
} from "./helpers/user-e2e-db";

const cookieName = isProdE2eTarget ? AUTH_COOKIE_NAME_PROD : AUTH_COOKIE_NAME_DEV;
const suffix = Date.now();
const saUsername = `e2e_sa_2b_${suffix}`;
const editorUsername = `e2e_ed_2b_${suffix}`;
const createdBendaharaUsername = `bendahara.e2e.${suffix}`;
const actorPassword = "KunciAman#2026@YayasanPurwakarta";
const bendaharaNewPassword = "SandiBendahara#2026@Purwakarta";

let saSessionToken = "";
let saRawSecret: Buffer;
let editorSessionToken = "";
let capturedTempPassword = "";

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

function attachCspWatcher(page: Page): string[] {
  const violations: string[] = [];
  page.on("console", (msg) => {
    const text = msg.text().toLowerCase();
    if (text.includes("content security policy") || text.includes("violated directive")) {
      violations.push(msg.text());
    }
  });
  return violations;
}

test.describe("E2E Fase 2b: Manajemen Pengguna, Peran & Penegakan HTTP 403", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    const sa = await createE2eActorWithSession({
      username: saUsername,
      name: "Super Admin E2E 2b",
      roleCode: "SUPER_ADMIN",
      password: actorPassword,
      reauthMinutesAgo: 10, // sengaja > 5 menit agar modal step-up reauth teruji
    });
    saSessionToken = sa.token;
    saRawSecret = sa.rawTotpSecret;

    const editor = await createE2eActorWithSession({
      username: editorUsername,
      name: "Editor Tanpa Audit",
      roleCode: "EDITOR_KONTEN",
      password: actorPassword,
    });
    editorSessionToken = editor.token;
  });

  test.afterAll(async () => {
    await cleanupE2eUsersByUsernames([
      saUsername,
      editorUsername,
      createdBendaharaUsername,
    ]);
  });

  test("1. Super Admin membuat pengguna Bendahara dengan step-up reauth 5 menit & sandi sementara tampil sekali", async ({
    page,
  }) => {
    const cspViolations = attachCspWatcher(page);
    await page.context().addCookies(buildCookie(saSessionToken));

    await page.goto("/admin/pengguna");
    await expect(page.locator("h1")).toContainText("Manajemen Pengguna");

    await page.getByRole("link", { name: /Tambah Pengguna/i }).click();
    await expect(page).toHaveURL(/\/admin\/pengguna\/tambah/);
    await page.fill("input[name='username']", createdBendaharaUsername);
    await page.fill("input[name='name']", "Bendahara Uji Fase 2b");
    await page.fill(
      "input[name='email']",
      `${createdBendaharaUsername}@yayasan-nurjaman.org`
    );
    await page.getByRole("checkbox", { name: /Bendahara/i }).click();
    await page.click("button:has-text('Buat Akun')");

    // Modal Re-autentikasi 5 menit wajib muncul karena reauthAt diset 10 menit lalu
    await expect(
      page.getByRole("dialog", { name: /Konfirmasi Identitas Ulang/i })
    ).toBeVisible({ timeout: 10000 });
    const step = BigInt(Math.floor(Date.now() / 30000));
    const totpCode = calculateTotpCode(saRawSecret, step);
    await page.fill("input[name='reauthPassword']", actorPassword);
    await page.fill("input[name='reauthTotp']", totpCode);
    await page.click("button:has-text('Verifikasi & Lanjutkan')");

    const tempCodeLocator = page.locator("[data-testid='temp-password-value']");
    await expect(tempCodeLocator).toBeVisible({ timeout: 10000 });
    capturedTempPassword = (await tempCodeLocator.innerText()).trim();
    expect(capturedTempPassword.length).toBeGreaterThanOrEqual(16);

    await page.click("button:has-text('Saya Sudah Menyalinnya')");
    await expect(
      page.locator("table").getByText(`@${createdBendaharaUsername}`)
    ).toBeVisible({
      timeout: 10000,
    });
    expect(cspViolations).toEqual([]);
  });

  test("2. pengguna Bendahara baru login pakai sandi sementara -> wajib ganti sandi -> enroll 2FA -> masuk /admin", async ({
    page,
  }) => {
    expect(capturedTempPassword.length).toBeGreaterThanOrEqual(16);
    const cspViolations = attachCspWatcher(page);

    await page.goto("/masuk");
    await page.fill("input[name='username']", createdBendaharaUsername);
    await page.fill("input[name='password']", capturedTempPassword);
    await page.click("button[type='submit']");

    await expect(page).toHaveURL(/\/ganti-password/, { timeout: 10000 });
    await page.fill("input[name='currentPassword']", capturedTempPassword);
    await page.fill("input[name='newPassword']", bendaharaNewPassword);
    await page.fill("input[name='confirmPassword']", bendaharaNewPassword);
    await page.click("button[type='submit']");

    await expect(page).toHaveURL(/\/2fa\/setup/, { timeout: 10000 });
    const secretText = (await page.locator("code").innerText()).trim();
    const rawSecret = decodeBase32(secretText);
    const step = BigInt(Math.floor(Date.now() / 30000));
    const totp = calculateTotpCode(rawSecret, step);
    await page.fill("input[name='code']", totp);
    await page.click("button[type='submit']");

    await expect(page.locator("text=Simpan Kode Pemulihan Anda!")).toBeVisible({
      timeout: 10000,
    });
    await page.getByRole("checkbox").click();
    await page.click("button:has-text('Lanjutkan ke Panel Administrasi')");

    await expect(page).toHaveURL(/\/admin/, { timeout: 10000 });
    await expect(page.locator("h1")).toContainText("Bendahara Uji Fase 2b");
    expect(cspViolations).toEqual([]);
  });

  test("3. peran tanpa audit.view tidak melihat menu Jejak Audit dan mendapat HTTP 403 di /admin/audit", async ({
    page,
  }) => {
    await page.context().addCookies(buildCookie(editorSessionToken));
    await page.goto("/admin");
    await expect(page.locator("aside")).toBeVisible();
    await expect(page.locator("aside a:has-text('Jejak Audit')")).toHaveCount(0);

    const httpResp = await page.request.get("/admin/audit");
    expect(httpResp.status()).toBe(403);

    const navResp = await page.goto("/admin/audit");
    expect(navResp?.status()).toBe(403);
    await expect(page.getByText("403 — Akses Ditolak")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Anda Tidak Memiliki Izin/i })
    ).toBeVisible();
  });

  test("4. halaman /admin/peran mengunci SUPER_ADMIN dan menyimpan pembaruan izin peran lain", async ({
    page,
  }) => {
    const cspViolations = attachCspWatcher(page);
    await page.context().addCookies(buildCookie(saSessionToken));

    await page.goto("/admin/peran");
    await expect(page.locator("h1")).toContainText("Peran & Matriks Izin");
    await expect(page.getByText("Terkunci Penuh", { exact: true })).toBeVisible();

    const superAdminCheckbox = page.getByRole("checkbox", {
      name: "users.view untuk SUPER_ADMIN",
    });
    await expect(superAdminCheckbox).toBeDisabled();

    const editorMediaUpload = page.getByRole("checkbox", {
      name: "media.upload untuk EDITOR_KONTEN",
    });
    const wasChecked = await editorMediaUpload.isChecked();
    await editorMediaUpload.click();
    await page.click("button:has-text('Simpan')");
    await expect(
      page
        .locator("#main-content")
        .getByText("Matriks izin untuk peran EDITOR_KONTEN berhasil disimpan.")
    ).toBeVisible({
      timeout: 10000,
    });

    // Kembalikan ke nilai awal agar DB uji bersih
    if (wasChecked !== (await editorMediaUpload.isChecked())) {
      await editorMediaUpload.click();
      await page.click("button:has-text('Simpan')");
      await expect(
        page
          .locator("#main-content")
          .getByText("Matriks izin untuk peran EDITOR_KONTEN berhasil disimpan.")
      ).toBeVisible({
        timeout: 10000,
      });
    }
    expect(cspViolations).toEqual([]);
  });
});

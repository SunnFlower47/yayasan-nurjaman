import { test, expect } from "@playwright/test";
import { PASSWORD_MIN_LENGTH } from "../../src/modules/auth/constants";
import { calculateTotpCode, decodeBase32 } from "../../src/modules/auth/helpers/totp";
import { setupIsolatedTestUser, cleanupIsolatedTestUser } from "./helpers/test-user";

const initialTestPassword = "KunciAman#2026@YayasanNurjamanPurwakarta";
const newSecurePassword = "SandiBaru#2026@YayasanPurwakarta";
const testUsername = "e2e_test_user";

test.describe("E2E Autentikasi Pengurus, Sesi, Ganti Sandi & 2FA TOTP Wajib", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async () => {
    await setupIsolatedTestUser(testUsername, initialTestPassword);
  });

  test.afterAll(async () => {
    await cleanupIsolatedTestUser(testUsername);
  });

  test("1. akses /admin tanpa sesi otomatis diarahkan ke /masuk", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/masuk/);
    await expect(page.locator("h1")).toContainText("Masuk Panel Pengurus");
  });

  test("2. halaman /masuk bebas dari pelanggaran CSP di konsol browser", async ({
    page,
  }) => {
    const cspViolations: string[] = [];
    page.on("console", (msg) => {
      const text = msg.text();
      if (
        text.toLowerCase().includes("content security policy") ||
        text.toLowerCase().includes("csp")
      ) {
        cspViolations.push(text);
      }
    });

    await page.goto("/masuk");
    await page.waitForLoadState("networkidle");

    expect(cspViolations).toEqual([]);
    await expect(page.locator("input[name='username']")).toBeVisible();
    await expect(page.locator("input[name='password']")).toBeVisible();
  });

  test("3. login dengan password salah menampilkan pesan kesalahan dan tidak menyetel cookie sesi", async ({
    page,
  }) => {
    await page.goto("/masuk");
    await page.fill("input[name='username']", testUsername);
    await page.fill("input[name='password']", "PasswordSalah123!");
    await page.click("button[type='submit']");

    const alertLocator = page.locator("form [role='alert']");
    await expect(alertLocator).toBeVisible();
    await expect(alertLocator).toContainText("Username atau password salah");

    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find(
      (c) => c.name === "session" || c.name === "__Host-session"
    );
    expect(sessionCookie).toBeUndefined();
  });

  test("4. alur lengkap: login pertama, wajib ganti sandi, enroll 2FA TOTP, login dengan kode, dan jalur recovery code", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const cspViolations: string[] = [];
    page.on("console", (msg) => {
      const text = msg.text();
      if (
        text.toLowerCase().includes("content security policy") ||
        text.toLowerCase().includes("violated directive")
      ) {
        cspViolations.push(text);
      }
    });

    await page.goto("/masuk");
    await page.fill("input[name='username']", testUsername);
    await page.fill("input[name='password']", initialTestPassword);
    await page.click("button[type='submit']");

    await expect(page).toHaveURL(/\/ganti-password/, { timeout: 10000 });
    await expect(page.locator("h1")).toContainText("Perbarui Kata Sandi");

    const newPwdInput = page.locator("input[name='newPassword']");
    await expect(newPwdInput).toHaveAttribute(
      "placeholder",
      `Minimal ${PASSWORD_MIN_LENGTH} karakter aman`
    );

    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find(
      (c) => c.name === "session" || c.name === "__Host-session"
    );
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.httpOnly).toBe(true);
    expect(sessionCookie?.sameSite).toBe("Lax");
    expect(sessionCookie?.path).toBe("/");
    if (sessionCookie?.name === "__Host-session") {
      expect(sessionCookie.secure).toBe(true);
    }

    await page.fill("input[name='currentPassword']", initialTestPassword);
    await page.fill("input[name='newPassword']", newSecurePassword);
    await page.fill("input[name='confirmPassword']", newSecurePassword);
    await page.click("button[type='submit']");

    await expect(page).toHaveURL(/\/2fa\/setup/, { timeout: 10000 });
    await expect(page.locator("h1")).toContainText("Penyiapan 2FA TOTP Wajib");

    const qrImage = page.locator("img[alt='Kode QR Autentikator 2FA']");
    await expect(qrImage).toBeVisible();
    const qrSrc = await qrImage.getAttribute("src");
    expect(qrSrc).toMatch(/^data:image\/png;base64,/);

    const secretKeyElem = page.locator("code");
    await expect(secretKeyElem).toBeVisible();
    const secretKey = (await secretKeyElem.innerText()).trim();
    expect(secretKey.length).toBeGreaterThan(15);

    const rawSecret = decodeBase32(secretKey);
    const step = BigInt(Math.floor(Date.now() / 30000));
    const totpCode = calculateTotpCode(rawSecret, step);

    await page.fill("input[name='code']", totpCode);
    await page.click("button[type='submit']");

    await expect(page.locator("text=Simpan Kode Pemulihan Anda!")).toBeVisible({
      timeout: 10000,
    });
    const recoveryCodeElements = page.locator(".grid.grid-cols-2 div");
    const recoveryCodesCount = await recoveryCodeElements.count();
    expect(recoveryCodesCount).toBe(10);

    const firstRecoveryCode = (await recoveryCodeElements.first().innerText()).trim();

    await page.check("input[type='checkbox']");
    await page.click("button:has-text('Lanjutkan ke Panel Administrasi')");

    await expect(page).toHaveURL(/\/admin/, { timeout: 10000 });
    await expect(page.locator("h1")).toContainText("Halo,");

    await expect(page.locator("aside")).toBeVisible();
    await page.click("a:has-text('Jejak Audit')");
    await expect(page).toHaveURL(/\/admin\/audit/, { timeout: 10000 });
    await expect(page.locator("h1")).toContainText("Jejak Audit Sistem");

    await page.click("a:has-text('Keamanan 2FA')");
    await expect(page).toHaveURL(/\/admin\/keamanan/, { timeout: 10000 });
    await expect(page.locator("h1")).toContainText("Pengaturan Keamanan Akun");
    await expect(page.locator("text=Aktif & Terproteksi")).toBeVisible();

    await page.click("button:has-text('Keluar')");
    await expect(page).toHaveURL(/\/masuk/);

    await page.fill("input[name='username']", testUsername);
    await page.fill("input[name='password']", newSecurePassword);
    await page.click("button[type='submit']");

    await expect(page).toHaveURL(/\/verifikasi-2fa/, { timeout: 10000 });
    await expect(page.locator("h1")).toContainText("Verifikasi Dua Faktor");

    const step2 = BigInt(Math.floor(Date.now() / 30000)) + 1n;
    const totpCode2 = calculateTotpCode(rawSecret, step2);
    await page.fill("input[name='code']", totpCode2);
    await page.click("button[type='submit']");

    await expect(page).toHaveURL(/\/admin/, { timeout: 10000 });
    await expect(page.locator("h1")).toContainText("Halo,");

    await page.click("button:has-text('Keluar')");
    await expect(page).toHaveURL(/\/masuk/);

    await page.fill("input[name='username']", testUsername);
    await page.fill("input[name='password']", newSecurePassword);
    await page.click("button[type='submit']");

    await expect(page).toHaveURL(/\/verifikasi-2fa/, { timeout: 10000 });

    await page.click("button:has-text('Gunakan kode pemulihan')");
    await expect(page.locator("label:has-text('Kode Pemulihan Cadangan')")).toBeVisible();

    await page.fill("input[name='code']", firstRecoveryCode);
    await page.click("button[type='submit']");

    await expect(page).toHaveURL(/\/admin/, { timeout: 10000 });
    await expect(page.locator("h1")).toContainText("Halo,");

    expect(cspViolations).toEqual([]);
  });
});

import { expect, test } from "@playwright/test";
import {
  AUTH_COOKIE_NAME_DEV,
  AUTH_COOKIE_NAME_PROD,
} from "../../src/modules/auth/constants";
import {
  cleanupE2eUsersByUsernames,
  createE2eActorWithSession,
  isProdE2eTarget,
} from "./helpers/user-e2e-db";

const suffix = Date.now().toString(36).slice(-5);
const saUsername = `e2e_exp_sa_${suffix}`;
const anggotaOnlyUsername = `e2e_exp_ed_${suffix}`;
const cookieName = isProdE2eTarget ? AUTH_COOKIE_NAME_PROD : AUTH_COOKIE_NAME_DEV;

function buildE2eCookie(token: string) {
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

test.describe("E2E Pusat Ekspor & Impor Terpusat, Menu Keuangan Sidebar, & Form Full-Width", () => {
  test.describe.configure({ mode: "serial" });

  let saToken = "";
  let editorToken = "";

  test.beforeAll(async () => {
    const sa = await createE2eActorWithSession({
      username: saUsername,
      name: "E2E Export SuperAdmin",
      roleCode: "SUPER_ADMIN",
      password: "Password!Export2026",
    });
    saToken = sa.token;

    const ed = await createE2eActorWithSession({
      username: anggotaOnlyUsername,
      name: "E2E Export Editor",
      roleCode: "EDITOR_KONTEN",
      password: "Password!Export2026",
    });
    editorToken = ed.token;
  });

  test.afterAll(async () => {
    await cleanupE2eUsersByUsernames([saUsername, anggotaOnlyUsername]);
  });

  test("1. Sidebar memuat menu Keuangan, Ekspor & Impor, dan Pengaturan; RBAC memblokir akses tak berizin", async ({
    browser,
  }) => {
    const edCtx = await browser.newContext();
    await edCtx.addCookies(buildE2eCookie(editorToken));
    const deniedRes = await edCtx.request.get("/admin/ekspor-impor");
    expect(deniedRes.status()).toBe(403);
    const deniedFinExport = await edCtx.request.get(
      "/admin/keuangan/ekspor?dataset=trial_balance&fileFormat=xlsx"
    );
    expect(deniedFinExport.status()).toBe(403);
    await edCtx.close();

    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addCookies(buildE2eCookie(saToken));
    const page = await ctx.newPage();

    await page.goto("/admin");
    const sidebar = page.getByLabel("Navigasi panel pengurus");
    await expect(sidebar.getByRole("link", { name: "Ekspor & Impor" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Pengaturan" })).toBeVisible();
    const financeToggle = sidebar.getByRole("button", { name: "Keuangan" });
    await expect(financeToggle).toBeVisible();
    await financeToggle.click();
    await expect(sidebar.getByRole("link", { name: "Transaksi" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Jurnal Umum" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Neraca Saldo" })).toBeVisible();

    await page.goto("/admin/anggota/tambah");
    const formWidth = await page.locator("main form").first().boundingBox();
    const headerWidth = await page.locator("main .rounded-lg").first().boundingBox();
    expect(formWidth && headerWidth).toBeTruthy();
    expect(Math.abs((formWidth?.width ?? 0) - (headerWidth?.width ?? 0))).toBeLessThan(8);
    await expect(page.locator('input[name="birthPlace"]')).toBeVisible();
    await expect(page.locator('input[name="ktaNo"]')).toBeVisible();
    await expect(page.locator('textarea[name="notes"]')).toBeVisible();

    await ctx.close();
  });

  test("2. Ekspor Excel (.xlsx), PDF (.pdf), Word (.docx), dan tab Keuangan di /admin/ekspor-impor", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addCookies(buildE2eCookie(saToken));
    const page = await ctx.newPage();

    const cspErrors: string[] = [];
    page.on("console", (msg) => {
      if (
        msg.type() === "error" &&
        msg.text().toLowerCase().includes("content security policy")
      ) {
        cspErrors.push(msg.text());
      }
    });

    await page.goto("/admin/ekspor-impor");
    await expect(
      page.getByRole("heading", { name: /Pusat Ekspor & Impor Data/i })
    ).toBeVisible();

    const [xlsxDl] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /Unduh Excel \(\.xlsx\)/i }).click(),
    ]);
    expect(xlsxDl.suggestedFilename()).toMatch(/anggota-ynbp-.*\.xlsx$/);

    const pdfRes = await ctx.request.get("/admin/anggota/ekspor?fileFormat=pdf");
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()["content-type"]).toContain("application/pdf");
    expect(pdfRes.headers()["x-content-type-options"]).toBe("nosniff");
    expect((await pdfRes.body()).subarray(0, 5).toString("utf8")).toBe("%PDF-");

    const docxRes = await ctx.request.get("/admin/anggota/ekspor?fileFormat=docx");
    expect(docxRes.status()).toBe(200);
    expect(docxRes.headers()["content-type"]).toContain("wordprocessingml.document");
    expect((await docxRes.body()).subarray(0, 2).toString("utf8")).toBe("PK");

    await page.getByRole("tab", { name: "Ekspor Keuangan" }).click();
    const [finDl] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /Unduh Excel \(\.xlsx\)/i }).click(),
    ]);
    expect(finDl.suggestedFilename()).toMatch(/neraca-saldo-ynbp-.*\.xlsx$/);

    expect(cspErrors).toEqual([]);
    await ctx.close();
  });
});

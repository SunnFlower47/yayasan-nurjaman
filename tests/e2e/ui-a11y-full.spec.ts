import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  AUTH_COOKIE_NAME_DEV,
  AUTH_COOKIE_NAME_PROD,
} from "../../src/modules/auth/constants";
import {
  cleanupE2eUsersByUsernames,
  createE2eActorWithSession,
  isProdE2eTarget,
} from "./helpers/user-e2e-db";

const suffix = Date.now();
const actorUsername = `a11y_e2e_${suffix}`;
const cookieName = isProdE2eTarget ? AUTH_COOKIE_NAME_PROD : AUTH_COOKIE_NAME_DEV;

function buildAuthCookie(token: string) {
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

async function runAxeOnPath(page: Page, path: string, externalReqs: string[]) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const res = await page.goto(path, { waitUntil: "load" });
  expect(res?.status()).toBe(200);

  const overflowDesktop = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflowDesktop).toBe(false);

  const axe = await new AxeBuilder({ page }).analyze();
  const serious = axe.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical"
  );
  console.log(
    `AXE_SCREEN [${path}]: passes=${axe.passes.length} violations=${axe.violations.length} seriousOrCritical=${serious.length}`
  );
  if (serious.length > 0) {
    console.log(JSON.stringify(serious, null, 2));
  }
  expect(serious).toEqual([]);

  await page.setViewportSize({ width: 390, height: 844 });
  const overflowMobile = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflowMobile).toBe(false);
  expect(externalReqs).toEqual([]);
}

test.describe("E2E Aksesibilitas & Navigasi Keyboard UI Foundation", () => {
  test.describe.configure({ mode: "serial" });

  let sessionToken = "";

  test.beforeAll(async () => {
    const actor = await createE2eActorWithSession({
      username: actorUsername,
      name: "E2E A11y Tester",
      roleCode: "SUPER_ADMIN",
      password: "KunciAman#2026@YayasanPurwakarta",
    });
    sessionToken = actor.token;
  });

  test.afterAll(async () => {
    await cleanupE2eUsersByUsernames([actorUsername]);
  });

  test("1. seluruh layar utama bebas pelanggaran axe serious/critical, overflow, dan request eksternal", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const externalReqs: string[] = [];
    const guestCtx = await browser.newContext({ ignoreHTTPSErrors: true });
    const guestPage = await guestCtx.newPage();
    guestPage.on("request", (req) => {
      const u = req.url();
      if (
        !u.startsWith("http://localhost:") &&
        !u.startsWith("https://localhost") &&
        !u.startsWith("http://127.0.0.1:") &&
        !u.startsWith("data:") &&
        !u.startsWith("blob:")
      ) {
        externalReqs.push(u);
      }
    });
    await runAxeOnPath(guestPage, "/masuk", externalReqs);
    await guestCtx.close();

    const adminCtx = await browser.newContext({ ignoreHTTPSErrors: true });
    await adminCtx.addCookies(buildAuthCookie(sessionToken));
    const page = await adminCtx.newPage();
    page.on("request", (req) => {
      const u = req.url();
      if (
        !u.startsWith("http://localhost:") &&
        !u.startsWith("https://localhost") &&
        !u.startsWith("http://127.0.0.1:") &&
        !u.startsWith("data:") &&
        !u.startsWith("blob:")
      ) {
        externalReqs.push(u);
      }
    });

    const adminPaths = [
      "/admin",
      "/admin/profil-yayasan",
      "/admin/pengguna",
      "/admin/pengguna/tambah",
      "/admin/peran",
      "/admin/anggota",
      "/admin/anggota/tambah",
      "/admin/jabatan",
      "/admin/audit",
      "/admin/keamanan",
    ];
    for (const p of adminPaths) {
      await runAxeOnPath(page, p, externalReqs);
    }
    await adminCtx.close();
  });

  test("2. sidebar mobile tertutup default, desktop toggle rel ikon via keyboard, dan Radix Tabs keyboard nav", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
    await ctx.addCookies(buildAuthCookie(sessionToken));
    const page = await ctx.newPage();

    // Desktop collapse -> icon rail (<= 80px) & expand via keyboard
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/admin", { waitUntil: "load" });

    const aside = page.locator("aside[aria-label='Navigasi panel pengurus']");
    const expandedBox = await aside.boundingBox();
    expect(expandedBox?.width).toBeGreaterThanOrEqual(240);

    const collapseBtn = page.getByRole("button", { name: "Ciutkan sidebar ke ikon" });
    await collapseBtn.focus();
    await page.keyboard.press("Enter");
    await expect(aside).toHaveClass(/lg:w-16/);
    await expect(async () => {
      expect((await aside.boundingBox())?.width).toBeLessThanOrEqual(80);
    }).toPass();

    await page.reload({ waitUntil: "load" });
    await expect(aside).toHaveClass(/lg:w-16/);
    await expect(async () => {
      expect((await aside.boundingBox())?.width).toBeLessThanOrEqual(80);
    }).toPass();

    const expandBtn = page.getByRole("button", { name: "Perluas sidebar" });
    await expandBtn.focus();
    await page.keyboard.press("Enter");
    await expect(aside).toHaveClass(/w-64/);
    await expect(async () => {
      expect((await aside.boundingBox())?.width).toBeGreaterThanOrEqual(240);
    }).toPass();

    // Mobile drawer closed by default, opens on button click, closes on Escape
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/admin", { waitUntil: "load" });
    await expect(async () => {
      expect(((await aside.boundingBox())?.x ?? 0) < 0).toBe(true);
    }).toPass();

    await page.getByRole("button", { name: "Buka menu navigasi" }).click();
    await expect(async () => {
      expect(((await aside.boundingBox())?.x ?? -1) >= 0).toBe(true);
    }).toPass();

    await page.keyboard.press("Escape");
    await expect(async () => {
      expect(((await aside.boundingBox())?.x ?? 0) < 0).toBe(true);
    }).toPass();

    // Radix Tabs keyboard nav
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/admin/profil-yayasan", { waitUntil: "load" });
    const firstTab = page.getByRole("tab", { name: /Identitas Yayasan/i });
    await firstTab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /Aset Logo/i })).toHaveAttribute(
      "data-state",
      "active"
    );

    await ctx.close();
  });
});

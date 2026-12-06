import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { isProdE2eTarget } from "./helpers/user-e2e-db";

test.describe("E2E Aksesibilitas & Galeri Komponen /dev/ui", () => {
  test("1. /dev/ui bebas pelanggaran axe serious/critical, bebas overflow, bebas request eksternal, dan 404 di produksi", async ({
    page,
  }) => {
    if (isProdE2eTarget) {
      const res = await page.goto("/dev/ui");
      expect(res?.status()).toBe(404);
      return;
    }

    const externalRequests: string[] = [];
    const cspViolations: string[] = [];

    page.on("request", (req) => {
      const url = req.url();
      if (
        !url.startsWith("http://localhost:") &&
        !url.startsWith("http://127.0.0.1:") &&
        !url.startsWith("data:") &&
        !url.startsWith("blob:")
      ) {
        externalRequests.push(url);
      }
    });
    page.on("pageerror", (err) => {
      throw err;
    });

    await page.addInitScript(() => {
      window.addEventListener("securitypolicyviolation", (e) => {
        (window as unknown as { __csp: string[] }).__csp ??= [];
        (window as unknown as { __csp: string[] }).__csp.push(
          `${e.violatedDirective}:${e.blockedURI}`
        );
      });
    });

    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const res = await page.goto("/dev/ui", { waitUntil: "load" });
      expect(res?.status()).toBe(200);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow).toBe(false);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dev/ui", { waitUntil: "load" });

    const baseAxe = await new AxeBuilder({ page }).analyze();
    const seriousOrCritical = baseAxe.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    );
    console.log(
      `AXE_BASE_SUMMARY: passes=${baseAxe.passes.length} violations=${baseAxe.violations.length} seriousOrCritical=${seriousOrCritical.length}`
    );
    if (seriousOrCritical.length > 0) {
      console.log(JSON.stringify(seriousOrCritical, null, 2));
    }
    expect(seriousOrCritical).toEqual([]);

    // Uji interaksi komponen & MoneyInput BigInt
    const moneyInput = page.locator('input[inputmode="numeric"]');
    await moneyInput.fill("2500000");
    await expect(moneyInput).toHaveValue("2.500.000");

    // Uji mode kepadatan DataTable
    await page.getByRole("button", { name: "Padat" }).click();
    await page.getByRole("button", { name: "Kode" }).click();

    // Uji Dialog + Escape + axe saat dialog terbuka
    await page.getByRole("button", { name: /Buka Dialog/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    const dialogAxe = await new AxeBuilder({ page }).analyze();
    const dialogSerious = dialogAxe.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    );
    console.log(
      `AXE_DIALOG_SUMMARY: passes=${dialogAxe.passes.length} seriousOrCritical=${dialogSerious.length}`
    );
    expect(dialogSerious).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Uji ConfirmDialog destruktif menyebut nama spesifik
    await page.getByRole("button", { name: /ConfirmDialog Destruktif/i }).click();
    await expect(page.getByText(/Ahmad Nurjaman \(ANG-00012\)/i)).toBeVisible();
    await page.getByRole("button", { name: "Batal" }).click();

    const recordedCsp = await page.evaluate(
      () => (window as unknown as { __csp?: string[] }).__csp ?? []
    );
    expect([...cspViolations, ...recordedCsp]).toEqual([]);
    expect(externalRequests).toEqual([]);
  });
});

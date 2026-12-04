import { defineConfig, devices } from "@playwright/test";

const isCI = Boolean(process.env["CI"]);
const defaultE2eDbUrl =
  process.env["E2E_DATABASE_URL"] ||
  "postgresql://postgres:postgres_master_pass_123!@localhost:5432/yayasan_e2e_db?schema=public";

// Gunakan baseURL https:// jika sedang menguji stack produksi secara eksplisit.
// Jika tidak, SELALU gunakan server uji mandiri terisolasi di port 3100.
const isExplicitProd =
  process.env["NEXT_PUBLIC_APP_URL"]?.startsWith("https://") ||
  process.env["NODE_ENV"] === "production";

const baseURL = isExplicitProd ? "https://localhost" : "http://localhost:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  ...(isCI ? { workers: 1 } : {}),
  reporter: "list",
  use: {
    baseURL,
    ignoreHTTPSErrors: true,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        channel: "chrome",
      },
    },
  ],
  ...(!isExplicitProd
    ? {
        webServer: {
          command: "pnpm next dev -p 3100",
          url: "http://localhost:3100/api/health",
          reuseExistingServer: false,
          timeout: 120 * 1000,
          env: {
            PORT: "3100",
            NEXT_PUBLIC_APP_URL: "http://localhost:3100",
            DATABASE_URL: defaultE2eDbUrl,
          },
        },
      }
    : {}),
});

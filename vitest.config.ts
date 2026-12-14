import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "node",
    globals: true,
    fileParallelism: false,
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    env: {
      NODE_ENV: "test",
      DATABASE_URL:
        process.env["DATABASE_URL"] ||
        "postgresql://postgres:postgres_master_pass_123!@localhost:5432/yayasan_db?schema=public",
      ENCRYPTION_KEY_ACTIVE_ID: process.env["ENCRYPTION_KEY_ACTIVE_ID"] || "k1",
      ENCRYPTION_KEYS:
        process.env["ENCRYPTION_KEYS"] ||
        "k1:XSH9aj9tlmpITmISXrRFOd1yQB3H+DjEr/ZIFO9m3uc=",
      BLIND_INDEX_SECRET:
        process.env["BLIND_INDEX_SECRET"] ||
        "vitest-blind-index-secret-minimum-32-chars-key",
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});

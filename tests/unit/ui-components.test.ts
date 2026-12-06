import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatBigIntThousands,
  parseRupiahToBigInt,
} from "@/components/shared/MoneyInput";

vi.mock("@/app/dev/ui/components/dev-ui-gallery-client", () => ({
  DevUiGalleryClient: () => null,
}));

vi.mock("@/app/dev/ui/components/datatable-states-section", () => ({
  DataTableStatesSection: () => null,
}));

function walkTsxFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkTsxFiles(full));
    } else if (entry.name.endsWith(".tsx")) {
      out.push(full);
    }
  }
  return out;
}

describe("Unit Sistem Komponen UI Bersama", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("MoneyInput mem-parsing dan memformat integer Rupiah memakai BigInt tanpa float", () => {
    expect(parseRupiahToBigInt("Rp 1.250.000")).toBe(BigInt(1250000));
    expect(parseRupiahToBigInt("9007199254740993")).toBe(BigInt("9007199254740993"));
    expect(parseRupiahToBigInt("")).toBeNull();
    expect(parseRupiahToBigInt("abc")).toBeNull();
    expect(formatBigIntThousands(BigInt(1250000))).toBe("1.250.000");
    expect(formatBigIntThousands(null)).toBe("");
  });

  it("halaman /dev/ui memanggil notFound() di lingkungan produksi", async () => {
    const notFoundMock = vi.fn(() => {
      throw new Error("NEXT_NOT_FOUND");
    });
    vi.doMock("next/navigation", () => ({ notFound: notFoundMock }));
    vi.stubEnv("NODE_ENV", "production");

    const { default: DevUiGalleryPage } = await import("@/app/dev/ui/page");
    expect(() => DevUiGalleryPage()).toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalledTimes(1);
    vi.doUnmock("next/navigation");
  });

  it("aturan penegakan UI: bebas kontrol HTML mentah ad-hoc, Link>Button bersarang, dan loading.tsx admin", () => {
    const root = process.cwd();
    const uiFiles = [
      ...walkTsxFiles(path.join(root, "src", "modules")),
      ...walkTsxFiles(path.join(root, "src", "app", "(admin)")),
      ...walkTsxFiles(path.join(root, "src", "app", "(public)")),
    ];
    expect(uiFiles.length).toBeGreaterThan(10);

    for (const file of uiFiles) {
      const content = fs.readFileSync(file, "utf8");
      const rel = path.relative(root, file).replace(/\\/g, "/");

      expect(content, `${rel} tidak boleh pakai <select> mentah`).not.toMatch(
        /<select\b/
      );
      expect(
        content,
        `${rel} tidak boleh membungkus <Button> di dalam <Link>`
      ).not.toMatch(/<Link\b[^>]*>(?:(?!<\/Link>)[\s\S]){0,300}<Button\b/);
      expect(
        path.basename(file) === "loading.tsx" && rel.startsWith("src/app/(admin)/admin"),
        `${rel} dilarang karena Suspense streaming dapat menimpa status HTTP 403`
      ).toBe(false);
    }
  });
});

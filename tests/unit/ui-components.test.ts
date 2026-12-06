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
});

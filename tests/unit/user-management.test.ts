import { describe, it, expect, vi } from "vitest";
import { validatePasswordPolicy } from "@/modules/auth";
import {
  ensureNotLastSuperAdminChange,
  ensureNotSelfMutation,
  generateTemporaryPassword,
  haveSameStringSet,
  isSuperAdminRoleModified,
} from "@/modules/users";

describe("Unit Tests: Manajemen Pengguna & Perlindungan Super Admin", () => {
  it("menolak menonaktifkan atau mencabut Super Admin aktif terakhir", () => {
    expect(() =>
      ensureNotLastSuperAdminChange({
        currentlyActiveSuperAdmin: true,
        willRemainActiveSuperAdmin: false,
        otherActiveSuperAdminCount: 0,
      })
    ).toThrow(/minimal satu akun Super Admin/);

    expect(() =>
      ensureNotLastSuperAdminChange({
        currentlyActiveSuperAdmin: true,
        willRemainActiveSuperAdmin: false,
        otherActiveSuperAdminCount: 1,
      })
    ).not.toThrow();
  });

  it("menolak mutasi sensitif pada akun sendiri", () => {
    expect(() => ensureNotSelfMutation("user-1", "user-1", "menonaktifkan akun")).toThrow(
      /akun Anda sendiri/
    );
    expect(() =>
      ensureNotSelfMutation("user-1", "user-2", "menonaktifkan akun")
    ).not.toThrow();
  });

  it("mendeteksi perubahan peran dan modifikasi khusus SUPER_ADMIN", () => {
    expect(haveSameStringSet(["BENDAHARA", "KETUA"], ["KETUA", "BENDAHARA"])).toBe(true);
    expect(haveSameStringSet(["BENDAHARA"], ["KETUA"])).toBe(false);
    expect(isSuperAdminRoleModified(["KETUA"], ["KETUA", "SUPER_ADMIN"])).toBe(true);
    expect(isSuperAdminRoleModified(["SUPER_ADMIN", "KETUA"], ["KETUA"])).toBe(true);
    expect(isSuperAdminRoleModified(["KETUA"], ["BENDAHARA"])).toBe(false);
  });

  it("generator kata sandi sementara menghasilkan sandi acak kuat, lolos kebijakan, dan tidak memanggil console.log", () => {
    const logSpy = vi.spyOn(console, "log");
    const infoSpy = vi.spyOn(console, "info");

    const ctx = {
      username: "bendahara.test",
      email: "bendahara@yayasan-nurjaman.org",
    };

    const generated = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const pw = generateTemporaryPassword(ctx);
      expect(pw.length).toBeGreaterThanOrEqual(16);
      expect(validatePasswordPolicy(pw, ctx).valid).toBe(true);
      generated.add(pw);
    }

    expect(generated.size).toBe(10);
    expect(logSpy).not.toHaveBeenCalled();
    expect(infoSpy).not.toHaveBeenCalled();

    logSpy.mockRestore();
    infoSpy.mockRestore();
  });
});

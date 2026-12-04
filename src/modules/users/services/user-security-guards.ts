import { ForbiddenError } from "@/lib/errors";

export function haveSameStringSet(a: string[], b: string[]): boolean {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size !== setB.size) return false;
  for (const item of setA) {
    if (!setB.has(item)) return false;
  }
  return true;
}

export function isSuperAdminRoleModified(
  beforeRoles: string[],
  afterRoles: string[]
): boolean {
  const hadSuper = beforeRoles.includes("SUPER_ADMIN");
  const hasSuper = afterRoles.includes("SUPER_ADMIN");
  return hadSuper !== hasSuper;
}

/**
 * Validasi aturan domain sebelum mutasi status/peran Super Admin terakhir.
 */
export function ensureNotLastSuperAdminChange(params: {
  currentlyActiveSuperAdmin: boolean;
  willRemainActiveSuperAdmin: boolean;
  otherActiveSuperAdminCount: number;
}): void {
  if (
    params.currentlyActiveSuperAdmin &&
    !params.willRemainActiveSuperAdmin &&
    params.otherActiveSuperAdminCount < 1
  ) {
    throw new ForbiddenError(
      "Sistem wajib memiliki minimal satu akun Super Admin yang aktif."
    );
  }
}

export function ensureNotSelfMutation(
  actorUserId: string,
  targetUserId: string,
  actionLabel: string
): void {
  if (actorUserId === targetUserId) {
    throw new ForbiddenError(
      `Anda tidak diperbolehkan ${actionLabel} pada akun Anda sendiri melalui halaman Manajemen Pengguna.`
    );
  }
}

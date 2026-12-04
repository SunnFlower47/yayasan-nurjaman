# Changelog 0033 — Implementasi Fase 2b (Manajemen Pengguna dan Peran)

- **Tanggal**: 2026-11-25
- **Jenis**: Fitur & Keamanan (Fase 2b)
- **Lingkup**: Dokumentasi DB & Runbook, Skema & Migrasi Prisma, Katalog Izin & Seed, Modul Domain `users`, Step-Up Reauth, UI Admin, Penegakan HTTP 403, serta Tes Unit, Integrasi, dan E2E.

## Ringkasan Perubahan

1. **Basis Data & Dokumentasi (`users.version`)**:
   - Memperbarui [`docs/database/01-identitas-dan-akses.md`](file:///docs/database/01-identitas-dan-akses.md) dan [`docs/database/15-diff-vs-draf.md`](file:///docs/database/15-diff-vs-draf.md) terlebih dahulu sebelum perubahan skema.
   - Menambahkan kolom `version` (`INTEGER NOT NULL DEFAULT 1`) ke model `User` di [`prisma/schema/01-identity.prisma`](file:///prisma/schema/01-identity.prisma) beserta migrasi ekspansi `20261125000000_add_users_version`.

2. **Izin Granular & Step-Up Re-autentikasi**:
   - Memecah izin pengguna dan peran pada [`src/modules/auth/permissions.ts`](file:///src/modules/auth/permissions.ts) menjadi 10 izin granular: `users.view`, `users.create`, `users.update`, `users.disable`, `users.reset_password`, `users.reset_2fa`, `users.revoke_sessions`, `users.manage_super_admin`, `roles.view`, dan `roles.update`.
   - Memperbarui [`prisma/seed.ts`](file:///prisma/seed.ts) agar `SUPER_ADMIN` memperoleh semua izin lewat DB dan peran lain memiliki pemetaan minimal berlabel `(perlu ditinjau pemilik)`.
   - Menambahkan [`src/modules/auth/actions/reauthenticate.action.ts`](file:///src/modules/auth/actions/reauthenticate.action.ts) (verifikasi sandi dan TOTP 6 digit sekaligus) serta daftar & pencabutan sesi aktif pada `SessionService`.

3. **Modul Domain `src/modules/users/` & Halaman Admin**:
   - Membangun repositori, layanan, skema Zod berbatas `.max()`, dan Server Actions dengan pengecekan `requirePermission`, `requireRecentReauth(5)` (5 menit), optimistic locking `version`, larangan mutasi sensitif pada akun sendiri, penguncian transaksional `FOR UPDATE` pada peran `SUPER_ADMIN` agar sistem tidak kehilangan `SUPER_ADMIN` aktif terakhir, serta generator kata sandi sementara berentropi tinggi yang hanya ditampilkan sekali dan bebas dari jejak log.
   - Membangun UI `/admin/pengguna`, `/admin/pengguna/[id]`, dan `/admin/peran`, membarui `AdminSidebar` dan ringkasan `/admin`, serta mengaktifkan `experimental.authInterrupts` + `requirePagePermission` dan [`src/app/forbidden.tsx`](file:///src/app/forbidden.tsx) agar akses tanpa izin (termasuk `/admin/audit`) mengembalikan HTTP `403`.

4. **Dokumentasi Lupa Kata Sandi & Pengujian**:
   - Mendokumentasikan prosedur lupa kata sandi tanpa layanan email (alur reset oleh Super Admin) pada [`docs/deploy/RUNBOOK.md`](file:///docs/deploy/RUNBOOK.md).
   - Menambahkan pengujian unit [`tests/unit/user-management.test.ts`](file:///tests/unit/user-management.test.ts), integrasi [`tests/integration/user-management.test.ts`](file:///tests/integration/user-management.test.ts), dan E2E [`tests/e2e/user-role-management.spec.ts`](file:///tests/e2e/user-role-management.spec.ts).

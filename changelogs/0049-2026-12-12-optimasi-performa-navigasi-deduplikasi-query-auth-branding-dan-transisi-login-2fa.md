# [ID: 0049] optimasi-performa-navigasi-deduplikasi-query-auth-branding-dan-transisi-login-2fa

- **Tanggal & Waktu**: 2026-12-12 19.05 WIB (Asia/Jakarta)
- **Tipe Perubahan**: perf | ui | refactor | config
- **Fase / Modul**: Performa Navigasi Panel Admin & Transisi Autentikasi 2FA
- **Penulis / Agent**: Senior Full-Stack Engineer

---

## 1. Ringkasan Perubahan

Mengoptimalkan responsivitas perpindahan menu panel pengurus dan alur Login → 2FA melalui 4 perbaikan terukur: (1) deduplikasi validasi sesi per-request (`React.cache`), konsolidasi query RBAC (`JOIN` tunggal), query branding ringan (`getCachedBrandingInfo`), serta pembatasan log query Prisma di mode dev; (2) penghalusan transisi Login → 2FA (`router.prefetch`, `useTransition`, state tombol loading kontinu, dan `src/app/(public)/loading.tsx`); (3) indikator loading instan pada item menu `AdminSidebar` saat navigasi; dan (4) `experimental.optimizePackageImports` pada `next.config.ts` untuk Lucide dan Radix UI.

## 2. Latar Belakang & Alasan

1. Pengukuran log container dev menunjukkan 15+ query SQL berulang per perpindahan halaman (validasi sesi 2–3x, 6 query relasi RBAC, 6 query profil publik penuh hanya untuk nama & logo) ditambah spam log SQL ke stdout.
2. Pada `LoginForm.tsx`, tombol sempat berhenti loading sebelum `router.push("/verifikasi-2fa")` selesai memuat rute 2FA tanpa prefetch dan tanpa skeleton di segmen `(public)`.
3. Pengguna tidak mendapat umpan balik instan ketika mengklik tautan sidebar saat halaman belum ter-compile di dev.

## 3. Rincian File yang Berubah

- **Ditambah**:
  - `src/app/(public)/loading.tsx`
  - `src/modules/foundation-profile/services/branding-cache.ts`
- **Diubah**:
  - `next.config.ts`
  - `src/lib/db.ts`
  - `src/modules/auth/helpers/require-user.ts`
  - `src/modules/auth/repositories/rbac.repository.ts`
  - `src/modules/auth/components/LoginForm.tsx`
  - `src/modules/foundation-profile/repositories/profile.repository.ts`
  - `src/modules/foundation-profile/services/profile.service.ts`
  - `src/modules/foundation-profile/index.ts`
  - `src/app/(admin)/layout.tsx`
  - `src/app/(public)/masuk/page.tsx`
  - `src/app/(public)/verifikasi-2fa/page.tsx`
  - `src/app/(public)/2fa/setup/page.tsx`
  - `src/components/layout/AdminSidebar.tsx`
- **Dihapus**: Tidak ada

## 4. Perubahan Basis Data (Database)

- **Nama Migrasi**: `None`
- **Dampak Data**: Tidak ada perubahan skema basis data. Query baca RBAC (`getUserRoles`, `getUserPermissionCodes`) disederhanakan menjadi query SQL terparameterisasi `INNER JOIN` langsung pada tabel indeks eksisting.

## 5. Perubahan Dependensi (Dependencies)

- **Ditambah**: Tidak ada
- **Diubah / Dihapus**: Tidak ada

## 6. Dampak & Risiko

- Tidak mengubah kebijakan keamanan: verifikasi Argon2id, pengecekan 2FA wajib (`mfa_verified_at`), dan evaluasi RBAC murni dari basis data tetap identik; segmen `/admin/*` tetap bebas `loading.tsx` agar HTTP 403 tidak tertutupi streaming.
- Deduplikasi `React.cache` bersifat per-request di Server Components sehingga tidak menimbulkan cache basi lintas permintaan.

## 7. Prosedur Verifikasi

1. `pnpm check` (`eslint`, `tsc`, `vitest`, `prettier --check`, `check-layers.mjs`)
2. `pnpm test:e2e`
3. `pnpm gate`

## 8. Prosedur Rollback

1. Kembalikan commit optimasi melalui `git revert <commit-hash>` dan jalankan ulang `pnpm gate`.

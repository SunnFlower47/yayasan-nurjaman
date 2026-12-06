# [ID: 0043] tahap 4 terapkan sistem komponen dan layout responsif ke seluruh layar

- **Tanggal & Waktu**: 2026-12-06 20.15.52 WIB (Asia/Jakarta)
- **Tipe Perubahan**: ui | refactor | deps
- **Fase / Modul**: UI Foundation (Tahap 4: Layout, Auth, Dashboard, Profil, Pengguna, Anggota, Audit, Keamanan)
- **Penulis / Agent**: Senior Full-Stack Engineer

---

## 1. Ringkasan Perubahan

Menerapkan sistem komponen bersama berbasis Radix UI dan token `DESIGN-DIRECTION.md` serta 6 revisi pemilik ke seluruh layar yang ada: sidebar mobile tertutup default dengan laci responsif, desktop sidebar dapat dilipat menjadi rel ikon (`w-16`), header sidebar & navbar sejajar (`h-16`), logo langsung dari aset resmi `/brand/logo-yayasan-nurjaman.png`, halaman terpisah untuk pembuatan akun pengguna (`/admin/pengguna/tambah`) dan anggota (`/admin/anggota/tambah`), serta pemanfaatan aset ikon media sosial dan animasi Lottie aman-CSP.

## 2. Latar Belakang & Alasan

Menghilangkan modal pembuatan yang padat, inkonsistensi komponen antarmodul, kepadatan tabel audit/peran, serta meningkatkan responsivitas dan aksesibilitas antarmuka pengurus tanpa mengubah skema basis data maupun aturan keamanan.

## 3. Rincian File yang Berubah

- **Ditambah**:
  - `src/components/layout/AdminShell.tsx`, `AuthShell.tsx`, `nav-groups.ts`
  - `src/components/shared/LottieAsset.tsx`, `SocialIcon.tsx`, `StatusPageCard.tsx`
  - `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/(admin)/admin/loading.tsx`
  - `src/app/(admin)/admin/dashboard-sections.tsx`
  - `src/app/(admin)/admin/pengguna/tambah/page.tsx` & `src/modules/users/components/CreateUserPageView.tsx`
  - `src/app/(admin)/admin/anggota/tambah/page.tsx` & `src/modules/members/components/CreateMemberPageView.tsx`
  - `src/app/(admin)/admin/audit/AuditFilterToolbar.tsx`, `audit-columns.tsx`
  - `src/modules/members/components/MemberImportPreview.tsx`
  - `public/icon/*`, `public/lottie-assets/*`
- **Diubah**:
  - `package.json`, `pnpm-lock.yaml` (`lottie-web@5.13.0`)
  - `src/components/layout/{AdminHeader,AdminSidebar}.tsx`, `src/app/(admin)/layout.tsx`, `src/app/forbidden.tsx`
  - `src/components/shared/{EmptyState,ReauthDialog,index}.ts`
  - Layar auth, dashboard, profil yayasan, manajemen pengguna & peran, manajemen anggota & jabatan & cetak A4, jejak audit, dan keamanan 2FA.
- **Dihapus**:
  - `src/modules/users/components/CreateUserDialog.tsx`
  - `src/modules/members/components/CreateMemberDialog.tsx`

## 4. Perubahan Basis Data (Database)

- **Nama Migrasi**: `None`
- **Dampak Data**: Tidak ada perubahan skema basis data.

## 5. Perubahan Dependensi (Dependencies)

- **Ditambah**: `lottie-web@5.13.0` (`pnpm audit --prod`: 0 kerentanan).
- **Diubah / Dihapus**: Tidak ada.

## 6. Dampak & Risiko

Perubahan struktur kontrol (Select Radix dan tautan halaman tambah terpisah) akan disinkronkan dan diverifikasi pada Tahap 5 menggunakan Playwright E2E serta audit `@axe-core/playwright`.

## 7. Prosedur Verifikasi

1. `pnpm typecheck`
2. `pnpm lint`
3. `node scripts/check-layers.mjs`
4. `pnpm vitest run` (`17` files, `109` tests passed)

## 8. Prosedur Rollback

1. `git revert <commit-hash>`

## 9. Status Pengujian

- [x] Linting bersih (`pnpm lint`)
- [x] Typecheck bersih (`pnpm typecheck`)
- [x] Batas lapisan bersih (`node scripts/check-layers.mjs`)
- [x] Unit & integrasi lulus (`pnpm vitest run` — 17 file, 109 tes)

## 10. Tautan Terkait & Catatan Keamanan

- Keputusan Terkait: `docs/UI-UX-RULES.md`, `docs/ui/DESIGN-DIRECTION.md`, `docs/SECURITY.md`.

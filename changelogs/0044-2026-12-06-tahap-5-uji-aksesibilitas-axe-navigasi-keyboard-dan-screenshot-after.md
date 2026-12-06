# [ID: 0044] tahap 5 uji aksesibilitas axe navigasi keyboard dan screenshot after

- **Tanggal & Waktu**: 2026-12-06 20.47.52 WIB (Asia/Jakarta)
- **Tipe Perubahan**: test | fix | security | a11y
- **Fase / Modul**: UI Foundation (Tahap 5: Verifikasi E2E, `@axe-core/playwright`, Navigasi Keyboard, dan Screenshot After)
- **Penulis / Agent**: Senior Full-Stack Engineer

---

## 1. Ringkasan Perubahan

Menyelaraskan selector E2E dengan komponen Radix UI dan halaman tambah terpisah, menambah suite `@axe-core/playwright` + uji navigasi keyboard (`tests/e2e/ui-a11y-full.spec.ts`), memperbaiki pemisahan aksi logout Server->Client serta menghilangkan streaming `loading.tsx` agar status HTTP 403 tetap akurat, dan menghasilkan 79 tangkapan layar "After" beserta halaman pembanding Before vs After di `artifacts/ui-review/index.html`.

## 2. Latar Belakang & Alasan

Selama verifikasi penuh E2E ditemukan: (a) impor barrel `@/modules/auth` dalam `AdminHeader` (komponen client) menyeret modul server `@node-rs/argon2`; (b) `<Link><Button>` menyebabkan nested-interactive; (c) segmen `admin/loading.tsx` menyebabkan HTTP 200 streaming sebelum `requirePermission(..., { httpForbidden: true })` berjalan; (d) `keyExtractor` di Server Component `/admin/audit` perlu berada dalam pembungkus client `AuditTableClient`.

## 3. Rincian File yang Berubah

- **Ditambah**:
  - `tests/e2e/ui-a11y-full.spec.ts`
  - `src/app/(admin)/admin/audit/AuditTableClient.tsx`
- **Diubah**:
  - `src/components/shared/Button.tsx`, `EmptyState.tsx`, `index.ts` (ekspor `getButtonClasses` untuk tautan bergaya tombol tanpa `<button>` bersarang)
  - `src/app/(admin)/layout.tsx`, `src/components/layout/AdminShell.tsx`, `AdminHeader.tsx` (oper `onLogout` dari Server Layout)
  - `src/app/(admin)/admin/audit/page.tsx`, `AuditFilterToolbar.tsx`
  - `src/modules/auth/components/{SecuritySettingsView,TwoFactorSetupForm}.tsx`
  - `src/modules/foundation-profile/components/ProfileSocialsTab.tsx`
  - `src/modules/members/components/{CreateMemberPageView,MemberDetailView,MemberImportView,MemberToolbarActions,PrintMembersView}.tsx`
  - `src/modules/users/components/{UserDetailView,UserMemberLinkPanel,UserSessionsTable}.tsx`
  - `tests/e2e/{auth,members-fase3,profile-management,user-role-management}.spec.ts`
- **Dihapus**:
  - `src/app/(admin)/admin/loading.tsx`

## 4. Perubahan Basis Data (Database)

- **Nama Migrasi**: `None`
- **Dampak Data**: Tidak ada perubahan skema basis data.

## 5. Perubahan Dependensi (Dependencies)

- **Ditambah**: Tidak ada
- **Diubah / Dihapus**: Tidak ada

## 6. Dampak & Risiko

Semua pemeriksaan E2E keamanan (proteksi rute, MFA HTTP enforcement, HTTP 403 RBAC, isolasi media publik vs privat, enkripsi NIK, optimistic locking) tetap hijau dengan 0 pelanggaran serious/critical axe-core.

## 7. Prosedur Verifikasi

1. `pnpm typecheck`
2. `pnpm lint`
3. `node scripts/check-layers.mjs`
4. `pnpm test:e2e` (33/33 passed)
5. `pnpm secrets:scan`

## 8. Prosedur Rollback

1. `git revert <commit-hash>`

## 9. Status Pengujian

- [x] Linting bersih (`pnpm lint`)
- [x] Typecheck bersih (`pnpm typecheck`)
- [x] E2E lulus penuh (`pnpm test:e2e` — 33 passed)
- [x] Axe-core serius/kritis = 0 di seluruh layar

## 10. Tautan Terkait & Catatan Keamanan

- Keputusan Terkait: `docs/SECURITY.md`, `docs/UI-UX-RULES.md`.

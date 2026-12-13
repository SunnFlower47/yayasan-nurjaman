# [ID: 0051] rapikan-pengelompokan-sidebar-dan-submenu-lipat-keuangan

- **Tanggal & Waktu**: 2026-12-13 16.06 WIB (Asia/Jakarta)
- **Tipe Perubahan**: ui | refactor
- **Fase / Modul**: Navigasi Panel Pengurus (`AdminSidebar`, `SidebarNavItems`, `nav-groups`)
- **Penulis / Agent**: Senior Full-Stack Engineer

---

## 1. Ringkasan Perubahan

Merapikan struktur sidebar pengurus menjadi 4 grup yang tegas dengan pemisah halus (**Utama**, **Operasional**, **Administrasi**, dan **Akun Saya**), menjadikan 8 menu Keuangan sebagai **submenu lipat (_collapsible_)** yang otomatis terbuka saat berada di rute `/admin/keuangan/*`, serta mengganti ikon duplikat _Bagan Akun & Kas_ menjadi `Landmark`.

## 2. Latar Belakang & Alasan

Sebelumnya sidebar menampilkan 19 tautan datar sekaligus (8 menu Keuangan berderet panjang + menu administrasi sistem tercampur dengan menu akun pribadi), sehingga sidebar tampak penuh dan kurang terstruktur.

## 3. Rincian File yang Berubah

- **Ditambah**:
  - `src/components/layout/SidebarNavItems.tsx`
- **Diubah**:
  - `src/components/layout/nav-groups.ts`
  - `src/components/layout/AdminSidebar.tsx`
  - `tests/e2e/export-center.spec.ts`
- **Dihapus**: Tidak ada

## 4. Perubahan Basis Data (Database)

- **Nama Migrasi**: `None`
- **Dampak Data**: Tidak ada.

## 5. Perubahan Dependensi (Dependencies)

- **Ditambah**: Tidak ada
- **Diubah / Dihapus**: Tidak ada

## 6. Dampak & Risiko

- Pada mode rel ikon desktop (`w-16` ciut), menu Keuangan tampil sebagai 1 ikon dengan Tooltip agar rel ikon tetap ringkas.
- Seluruh kontrol akses izin per item dan sub-item tetap ditegakkan identik.

## 7. Prosedur Verifikasi

1. `pnpm lint && pnpm typecheck && pnpm format:check && node scripts/check-layers.mjs`
2. `pnpm exec playwright test tests/e2e/export-center.spec.ts tests/e2e/ui-a11y-full.spec.ts tests/e2e/user-role-management.spec.ts`

## 8. Prosedur Rollback

1. `git revert <commit-hash>`.

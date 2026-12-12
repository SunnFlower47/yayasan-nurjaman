# [ID: 0050] perbaiki-sticky-sidebar-dan-navbar-saat-scroll-halaman

- **Tanggal & Waktu**: 2026-12-12 20.10 WIB (Asia/Jakarta)
- **Tipe Perubahan**: fix | ui
- **Fase / Modul**: Layout Panel Pengurus (`AdminShell`, `AdminSidebar`, `AdminHeader`)
- **Penulis / Agent**: Senior Full-Stack Engineer

---

## 1. Ringkasan Perubahan

Memperbaiki perilaku scroll pada panel admin agar `AdminSidebar` (desktop) dan `AdminHeader` (navbar atas) tetap menempel (_sticky_) di viewport saat pengguna menggulir halaman yang panjang (seperti Detail Anggota).

## 2. Latar Belakang & Alasan

1. Pembungkus `<div className="print:hidden">` di sekitar `<AdminHeader />` membatasi `position: sticky` hanya pada kotak setinggi 64px sehingga navbar ikut tergulir ke atas.
2. Wadah sidebar di desktop belum diberi `lg:sticky lg:top-0 lg:h-screen` dan `lg:h-full` sehingga sidebar ikut tergulir mengikuti tinggi konten halaman.

## 3. Rincian File yang Berubah

- **Ditambah**: Tidak ada
- **Diubah**:
  - `src/components/layout/AdminShell.tsx`
  - `src/components/layout/AdminHeader.tsx`
  - `src/components/layout/AdminSidebar.tsx`
- **Dihapus**: Tidak ada

## 4. Perubahan Basis Data (Database)

- **Nama Migrasi**: `None`
- **Dampak Data**: Tidak ada.

## 5. Perubahan Dependensi (Dependencies)

- **Ditambah**: Tidak ada
- **Diubah / Dihapus**: Tidak ada

## 6. Dampak & Risiko

- Pada mode cetak (`@media print`), `print:hidden` tetap menyembunyikan sidebar dan header secara utuh.
- Pada layar mobile/tablet (`< 1024px`), sidebar tetap bekerja sebagai drawer `fixed` tertutup bawaan, sedangkan navbar tetap menempel di atas.

## 7. Prosedur Verifikasi

1. `pnpm lint && pnpm typecheck && pnpm format:check && node scripts/check-layers.mjs`
2. `pnpm exec playwright test tests/e2e/ui-a11y-full.spec.ts`

## 8. Prosedur Rollback

1. `git revert <commit-hash>`.

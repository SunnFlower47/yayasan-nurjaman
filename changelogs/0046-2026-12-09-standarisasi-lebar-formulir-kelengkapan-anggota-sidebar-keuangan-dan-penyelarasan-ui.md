# [ID: 0046] standarisasi-lebar-formulir-kelengkapan-anggota-sidebar-keuangan-dan-penyelarasan-ui

- **Tanggal & Waktu**: 2026-12-09 23.22.08 WIB (Asia/Jakarta)
- **Tipe Perubahan**: ui | refactor | feat | docs
- **Fase / Modul**: UI Foundation & Penyelarasan Modul Keuangan / Pengaturan / Anggota
- **Penulis / Agent**: Senior Full-Stack Engineer

---

## 1. Ringkasan Perubahan

Menyetarakan lebar kartu formulir halaman penuh (`w-full`) agar sejajar dengan lebar `PageHeader` pada form `/admin/anggota/tambah` dan `/admin/pengguna/tambah`, melengkapi seluruh kolom pendaftaran anggota baru sekaligus (termasuk tempat/tanggal lahir, jabatan awal, nomor SK, nomor KTA, dan catatan), menambahkan grup menu **Keuangan**, **Pengaturan**, dan **Ekspor & Impor** ke sidebar pengurus (`AdminSidebar`), serta menyelaraskan 18 komponen Keuangan (`src/modules/finance/components/*`) dan `SystemSettingsView` ke komponen bersama `@/components/shared`.

## 2. Latar Belakang & Alasan

1. Formulir pada `/admin/anggota/tambah` sebelumnya terlalu sempit (`max-w-3xl`) dibanding header halaman dan tidak memuat field biodata lahir, jabatan awal, KTA, maupun catatan sehingga pengurus harus mengedit data dua kali.
2. Setelah merge `feat/fase-4-keuangan` ke `main`, modul keuangan belum muncul pada `AdminSidebar` dan masih memakai elemen `<select>` / `<input>` mentah yang melanggar aturan lint UI (`no-restricted-syntax`).

## 3. Rincian File yang Berubah

- **Ditambah**: Tidak ada
- **Diubah**:
  - `docs/UI-UX-RULES.md`
  - `src/app/(admin)/admin/anggota/tambah/page.tsx`
  - `src/app/(admin)/admin/dashboard-sections.tsx`
  - `src/components/layout/AdminSidebar.tsx`
  - `src/components/layout/nav-groups.ts`
  - `src/modules/members/components/CreateMemberPageView.tsx`
  - `src/modules/members/components/CreateMemberExtras.tsx`
  - `src/modules/users/components/CreateUserPageView.tsx`
  - `src/modules/settings/components/SystemSettingsView.tsx`
  - `src/modules/finance/components/*` (18 berkas komponen selaras dengan `Select`, `Input`, `DatePicker`, `Checkbox`, `Dialog`, `Button`, dan token tema)
  - `tests/e2e/finance-fase4.spec.ts` & `tests/e2e/members-kta-settings.spec.ts` (penyesuaian selektor Radix UI & `<Link>`)
- **Dihapus**: Tidak ada

## 4. Perubahan Basis Data (Database)

- **Nama Migrasi**: `None`
- **Dampak Data**: Tidak ada perubahan skema / dampak data.

## 5. Perubahan Dependensi (Dependencies)

- **Ditambah**: Tidak ada
- **Diubah / Dihapus**: Tidak ada

## 6. Dampak & Risiko

- Penyelarasan ke Radix `Select` & `Dialog` meningkatkan aksesibilitas keyboard (`Esc`, panah, label ARIA) serta konsistensi tampilan tanpa mengubah perilaku bisnis, validasi Zod, maupun keamanan server.
- Tidak ada query UI ke database dan tidak ada pelanggaran `check-layers.mjs`.

## 7. Prosedur Verifikasi

1. `pnpm check` (`eslint`, `tsc`, `vitest`, `prettier`, `check-layers.mjs`)
2. `pnpm test:e2e`
3. `pnpm gate`

## 8. Prosedur Rollback

1. Kembalikan commit terkait lewat `git revert <commit-hash>` dan jalankan ulang `pnpm gate`.

# [ID: 0047] pusat-ekspor-impor-excel-pdf-word-cetak-dan-dialog-loading-lottie

- **Tanggal & Waktu**: 2026-12-09 23.22.08 WIB (Asia/Jakarta)
- **Tipe Perubahan**: feat | ui | security | deps
- **Fase / Modul**: Pusat Ekspor & Impor Terpusat (`/admin/ekspor-impor`)
- **Penulis / Agent**: Senior Full-Stack Engineer

---

## 1. Ringkasan Perubahan

Membangun halaman dan modul terpusat `/admin/ekspor-impor` untuk mengekspor data Anggota dan Laporan Keuangan (Neraca Saldo, Daftar Jurnal Umum, Daftar Transaksi Operasional) ke format **Excel (`.xlsx`)**, **PDF (`.pdf`)**, **Word (`.docx`)**, **CSV (`.csv`)**, serta akses cetak langsung (`Cetak Daftar` / `Neraca Saldo`) dan impor CSV terintegrasi. Menambahkan modal pop-up loading beranimasi Lottie (`LoadingActionDialog`) agar pengguna melihat indikator progres selama pembuatan dokumen ekspor atau pemrosesan impor CSV.

## 2. Latar Belakang & Alasan

1. Tombol ekspor dan impor sebelumnya terpencar di halaman anggota dan hanya mendukung CSV serta cetak HTML.
2. Pengguna membutuhkan satu menu khusus terpusat untuk ekspor lintas modul dengan dukungan Excel, PDF, Word, cetak langsung, dan pop-up loading animasi Lottie selama berkas disiapkan di server.

## 3. Rincian File yang Berubah

- **Ditambah**:
  - `src/components/shared/LoadingActionDialog.tsx`
  - `src/lib/export-documents/{index.ts,sanitize.ts,xlsx-builder.ts,pdf-builder.ts,docx-builder.ts,http-response.ts}`
  - `src/modules/export-center/{index.ts,components/download-helper.ts,components/ExportImportHubView.tsx,components/MembersExportTab.tsx,components/FinanceExportTab.tsx}`
  - `src/modules/finance/services/finance-export.service.ts`
  - `src/app/(admin)/admin/ekspor-impor/page.tsx`
  - `src/app/(admin)/admin/keuangan/ekspor/route.ts`
  - `tests/unit/export-documents.test.ts`
  - `tests/e2e/export-center.spec.ts`
- **Diubah**:
  - `package.json`, `pnpm-lock.yaml`
  - `src/components/shared/index.ts`
  - `src/modules/finance/index.ts`
  - `src/modules/members/index.ts`, `schemas/import-export-schemas.ts`, `services/member-csv.service.ts`, `components/{MemberImportView.tsx,MemberToolbarActions.tsx,MemberTableView.tsx}`
  - `src/app/(admin)/admin/anggota/ekspor/route.ts`
- **Dihapus**: Tidak ada

## 4. Perubahan Basis Data (Database)

- **Nama Migrasi**: `None`
- **Dampak Data**: Tidak ada perubahan skema basis data. Seluruh ekspor tercatat pada `audit_logs` (`members.export` / `finance.export`) dan `security_events` (`DATA_EXPORTED`).

## 5. Perubahan Dependensi (Dependencies)

- **Ditambah**: `jszip@^3.10.2`, `pdf-lib@^1.17.1`, `docx@^9.16.2` (`pnpm audit --prod`: 0 kerentanan).
- **Diubah / Dihapus**: `exceljs` dan `write-excel-file` tidak jadi dipakai setelah verifikasi `pnpm audit --prod` mendeteksi kerentanan pada subdependensi `archiver`/`unzipper`/`minimatch`.

## 6. Dampak & Risiko

- Formula spreadsheet (`=`, `+`, `-`, `@`, `\t`, `\r`) dinetralkan dan kontrol XML/WinAnsi dibersihkan secara terpusat di `src/lib/export-documents/sanitize.ts`.
- Otorisasi server (`members.export`, `members.import`, `finance.view`) dan kewajiban `members.view_nik` + `requireRecentReauth(5)` untuk NIK penuh tetap ditegakkan ketat di route handler.

## 7. Prosedur Verifikasi

1. `pnpm test` (`tests/unit/export-documents.test.ts` memverifikasi magic bytes ZIP/PDF, escaping XML, dan netralisasi formula)
2. `pnpm test:e2e` (`tests/e2e/export-center.spec.ts`)
3. `pnpm gate`

## 8. Prosedur Rollback

1. `git revert <commit-hash>`, jalankan `pnpm install`, lalu `pnpm gate`.

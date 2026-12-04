# Changelog 0037 — Sub-fase 3c: Impor/Ekspor CSV & Halaman Cetak Anggota

- **Tanggal**: 2026-12-04
- **Tipe**: Feature (`feat/fase-3-anggota`)
- **Lingkup**: Migrasi `member_import_batches` & `member_import_errors`, utilitas CSV aman, alur impor 2 langkah, ekspor CSV berotorisasi, halaman cetak, dan pengujian penuh Fase 3.

## Ringkasan Perubahan

1. **Basis Data & Dokumentasi (`DATA_EXPORTED` & Batch Impor)**:
   - Menambahkan migrasi `20261204120000_fase_3c_member_import_tables` untuk tabel `member_import_batches`, `member_import_errors` (bebas kolom baris mentah agar NIK tidak pernah tersimpan plaintext di log galat), nilai enum `security_event_type` `DATA_EXPORTED`, dan `GRANT` minimal bagi `db_app`.
   - Memperbarui `docs/database/01-identitas-dan-akses.md`, `docs/database/15-diff-vs-draf.md`, `docs/MASTER-PLAN.md`, dan `docs/master-plan/03-anggota-dan-keuangan.md`.
2. **Impor CSV 2 Langkah (`/admin/anggota/impor`)**:
   - Menambahkan `src/modules/members/lib/csv.ts`, `schemas/import-export-schemas.ts`, `member-import.repository.ts`, `member-csv.service.ts`, dan `member-csv.action.ts`.
   - Validasi ukuran berkas maks 5 MB, maks 5.000 baris, kewajiban re-autentikasi 5 menit (`members.import`), rate limiting, templat CSV tanpa `member_no`, pratinjau dengan NIK tersamar, penerbitan `member_no` tanpa celah via `FOR UPDATE`, serta penolakan duplikat NIK tanpa menimpa data aktif.
3. **Ekspor CSV & Halaman Cetak (`/admin/anggota/ekspor`, `/admin/anggota/cetak`)**:
   - Seluruh sel ekspor CSV dinetralkan dari _CSV formula injection_ (`=`, `+`, `-`, `@`, `\t`, `\r`).
   - Ekspor baku memakai NIK tersamar (`members.export`). Ekspor NIK penuh (`?includeNik=true`) mewajibkan izin tambahan `members.view_nik` dan re-autentikasi aktif <= 5 menit. Mencatat `audit_logs` (`members.export`, tanpa NIK) dan `security_events` (`DATA_EXPORTED`).
   - Halaman `/admin/anggota/cetak` menampilkan daftar bersih siap cetak (`@media print` menyembunyikan navigasi admin) dengan NIK tersamar.
4. **Pengujian**:
   - Menambahkan uji unit sanitasi & parsing CSV di `tests/unit/members.test.ts`, uji integrasi impor/ekspor di `tests/integration/members.test.ts`, dan E2E lengkap Fase 3 di `tests/e2e/members-fase3.spec.ts`.

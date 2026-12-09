# Changelog 0041 — Sub-fase 4a: Mesin Buku Besar, COA DRAFT, Periode & Jurnal Umum

- **Tanggal**: 2026-12-05
- **Tipe**: Feature (`feat/fase-4-keuangan`)
- **Lingkup**: Migrasi tabel inti pembukuan, trigger integritas PostgreSQL, COA DRAFT ISAK 35, periode akuntansi, jurnal umum, buku besar, dan neraca saldo.

## Ringkasan Perubahan

1. **Basis Data & Trigger Integritas (`20261205000000_fase_4a_ledger_core`)**:
   - Menambahkan tabel `app_settings` (dari `02-pengaturan-profil-media.md`), `fiscal_years`, `accounting_periods`, `period_status_log`, `chart_of_accounts`, `cash_bank_accounts`, `journal_entries`, dan `journal_lines`.
   - Menegakkan invarian di PostgreSQL: `CHECK` debit/kredit non-negatif & tepat satu sisi > 0; constraint trigger `DEFERRABLE INITIALLY DEFERRED` keseimbangan `SUM(debit) == SUM(credit)` saat `POSTED`; trigger penolak `UPDATE`/`DELETE` langsung pada jurnal & baris `POSTED`/`VOID` serta penolak `INSERT` baris baru pada jurnal `POSTED`; trigger penolak posting ke periode `CLOSED`; `EXCLUDE USING gist` antari-tumpang-tindih pada tahun buku dan periode; kewajiban `net_asset_class` pada akun `REVENUE`/`EXPENSE`/`NET_ASSET`; kepemilikan tabel pada `db_migrator`; pencabutan `DELETE`/`TRUNCATE` pada jurnal dari `db_app`.
2. **Keuangan BigInt, COA DRAFT & Layanan Buku Besar**:
   - Menambahkan utilitas Rupiah berbasis `BigInt` murni (`src/lib/money.ts`) dan komponen bersama `MoneyInput`.
   - Menyemai draf COA nirlaba (`coa_validated = false`), 3 rekening kas/bank, tahun buku `2026` dengan 12 periode otomatis, dan 8 izin keuangan baru (`coa.view`, `coa.manage`, `finance.view`, `journal.create`, `journal.post`, `journal.void`, `period.close`, `period.reopen`).
   - Posting dan void dijalankan dalam isolasi `REPEATABLE READ` dengan retry serialisasi, penomoran tanpa celah `FOR UPDATE`, serta kunci optimistik `version`.
3. **Antarmuka & Pengujian**:
   - Menambahkan banner persisten `"Bagan akun contoh, belum divalidasi akuntan"` dengan tombol validasi Super Admin, serta halaman `/admin/keuangan/akun`, `/periode`, `/jurnal`, `/jurnal/[id]`, `/buku-besar`, dan `/neraca-saldo`.
   - Menambahkan uji unit `tests/unit/finance.test.ts` dan uji integrasi PostgreSQL asli `tests/integration/finance-ledger.test.ts`.

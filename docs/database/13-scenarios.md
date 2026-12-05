# 13-scenarios.md — 8 Skenario Keuangan Inti Yayasan (ISAK 35)

> **Status Dokumen**: **ILUSTRASI — PERLU VERIFIKASI AKUNTAN**
> **Klasifikasi**: Acuan Uji Integrasi Mesin Akuntansi Fase 4 (`docs/database/13-scenarios.md`)
> **Prinsip Pembukuan**:
>
> - Seluruh nilai uang dicatat sebagai integer Rupiah (`BIGINT`), tanpa pecahan desimal (ADR-015).
> - Pajak penghasilan atas pengeluaran termin/honor diabaikan sementara pada Skenario 3 & 4 karena modul perpajakan diimplementasikan di Fase 6.
> - Kode dan klasifikasi akun di bawah bersifat **DRAFT contoh — PERLU VERIFIKASI AKUNTAN** publik yayasan sebelum validasi COA resmi (`coa_validated` di `app_settings`).

---

## Ringkasan Draf Bagan Akun Acuan Skenario (`PERLU VERIFIKASI AKUNTAN`)

| Kode     | Nama Akun                                         | Tipe      | Saldo Normal | Kelas Aset Neto Bawaan |
| :------- | :------------------------------------------------ | :-------- | :----------- | :--------------------- |
| `1-1100` | Kas Operasional Tunai                             | `ASSET`   | `DEBIT`      | -                      |
| `1-1200` | Bank Operasional Yayasan                          | `ASSET`   | `DEBIT`      | -                      |
| `1-1300` | Bank Dana Terikat Pembangunan                     | `ASSET`   | `DEBIT`      | -                      |
| `1-1400` | Persediaan Barang Donasi / Non-Kas                | `ASSET`   | `DEBIT`      | -                      |
| `4-1100` | Pendapatan Donasi Tanpa Pembatasan                | `REVENUE` | `CREDIT`     | `WITHOUT_RESTRICTION`  |
| `4-1200` | Pendapatan Donasi Dengan Pembatasan               | `REVENUE` | `CREDIT`     | `WITH_RESTRICTION`     |
| `4-1300` | Pendapatan Donasi Non-Kas                         | `REVENUE` | `CREDIT`     | `WITHOUT_RESTRICTION`  |
| `4-2100` | Pelepasan Pembatasan — Reklasifikasi ke Bebas     | `REVENUE` | `CREDIT`     | `WITHOUT_RESTRICTION`  |
| `5-1200` | Beban Pembangunan & Sarana Program                | `EXPENSE` | `DEBIT`      | `WITH_RESTRICTION`     |
| `5-1300` | Beban Penyaluran Donasi Non-Kas                   | `EXPENSE` | `DEBIT`      | `WITHOUT_RESTRICTION`  |
| `5-2100` | Beban Honorarium & Jasa Narasumber                | `EXPENSE` | `DEBIT`      | `WITHOUT_RESTRICTION`  |
| `5-9100` | Pelepasan Pembatasan — Reklasifikasi dari Terikat | `EXPENSE` | `DEBIT`      | `WITH_RESTRICTION`     |

---

## Skenario 1: Donasi Tanpa Pembatasan Masuk ke Kas _(ILUSTRASI — PERLU VERIFIKASI AKUNTAN)_

**Deskripsi**: Donatur menyetor infak/donasi umum Rp 10.000.000 tunai ke Kas Operasional tanpa syarat pembatasan pemakaian.

**Tabel `financial_transactions`**

| Kolom                  | Nilai                            |
| :--------------------- | :------------------------------- |
| `txn_no`               | `TRX-2026-00001`                 |
| `type`                 | `INCOME`                         |
| `cash_bank_account_id` | Kas Operasional Tunai (`1-1100`) |
| `category_id`          | Donasi Umum (`4-1100`)           |
| `net_asset_class`      | `WITHOUT_RESTRICTION`            |
| `amount`               | `10000000`                       |
| `status`               | `POSTED`                         |

**Tabel `journal_entries` & `journal_lines`** (`entry_no = JRN-2026-00001`, `source = TRANSACTION`, `status = POSTED`)

| `line_no` | Akun                             |    `debit` |   `credit` | `net_asset_class`     |
| :-------- | :------------------------------- | ---------: | ---------: | :-------------------- |
| `1`       | `1-1100` Kas Operasional Tunai   | `10000000` |        `0` | -                     |
| `2`       | `4-1100` Pendapatan Donasi Bebas |        `0` | `10000000` | `WITHOUT_RESTRICTION` |

**Dampak ke Neraca Saldo**: `1-1100` Debit +Rp 10.000.000 | `4-1100` Kredit +Rp 10.000.000 (Total Debit = Kredit = Rp 10.000.000).

---

## Skenario 2: Donasi Terikat untuk Pembangunan _(ILUSTRASI — PERLU VERIFIKASI AKUNTAN)_

**Deskripsi**: Donatur mentransfer Rp 50.000.000 ke Bank Dana Terikat khusus untuk akad pembangunan asrama yatim (`restricted_funds`: `DANA-PEMBANGUNAN-01`).

**Tabel `financial_transactions`**

| Kolom                  | Nilai                                    |
| :--------------------- | :--------------------------------------- |
| `txn_no`               | `TRX-2026-00002`                         |
| `type`                 | `INCOME`                                 |
| `cash_bank_account_id` | Bank Dana Terikat Pembangunan (`1-1300`) |
| `category_id`          | Donasi Terikat Pembangunan (`4-1200`)    |
| `restricted_fund_id`   | `DANA-PEMBANGUNAN-01`                    |
| `net_asset_class`      | `WITH_RESTRICTION`                       |
| `amount`               | `50000000`                               |
| `status`               | `POSTED`                                 |

**Tabel `journal_entries` & `journal_lines`** (`entry_no = JRN-2026-00002`, `source = TRANSACTION`, `status = POSTED`)

| `line_no` | Akun                                   |    `debit` |   `credit` | `net_asset_class`  | `restricted_fund_id`  |
| :-------- | :------------------------------------- | ---------: | ---------: | :----------------- | :-------------------- |
| `1`       | `1-1300` Bank Dana Terikat Pembangunan | `50000000` |        `0` | -                  | `DANA-PEMBANGUNAN-01` |
| `2`       | `4-1200` Pendapatan Donasi Terikat     |        `0` | `50000000` | `WITH_RESTRICTION` | `DANA-PEMBANGUNAN-01` |

**Dampak ke Neraca Saldo (kumulatif s.d. Skenario 2)**: Debit = Kredit = Rp 60.000.000 (`1-1100` D 10 jt, `1-1300` D 50 jt, `4-1100` K 10 jt, `4-1200` K 50 jt).

---

## Skenario 3: Pengeluaran Pembangunan Bertermin _(ILUSTRASI — PERLU VERIFIKASI AKUNTAN)_

**Deskripsi**: Yayasan membayar termin 1 pembangunan asrama kepada kontraktor sebesar Rp 20.000.000 dari Bank Dana Terikat. _(Pajak konstruksi/PPh diabaikan di Fase 4, ditangani di Fase 6. Catatan: klasifikasi beban `5-1200` vs kapitalisasi Aset Dalam Penyelesaian `1-2100` bergantung kebijakan kapitalisasi dan **PERLU VERIFIKASI AKUNTAN**.)_

**Tabel `financial_transactions`**

| Kolom                  | Nilai                                    |
| :--------------------- | :--------------------------------------- |
| `txn_no`               | `TRX-2026-00003`                         |
| `type`                 | `EXPENSE`                                |
| `cash_bank_account_id` | Bank Dana Terikat Pembangunan (`1-1300`) |
| `category_id`          | Biaya Pembangunan Fasilitas (`5-1200`)   |
| `restricted_fund_id`   | `DANA-PEMBANGUNAN-01`                    |
| `net_asset_class`      | `WITH_RESTRICTION`                       |
| `amount`               | `20000000`                               |
| `status`               | `POSTED`                                 |

**Tabel `journal_entries` & `journal_lines`** (`entry_no = JRN-2026-00003`, `source = TRANSACTION`, `status = POSTED`)

| `line_no` | Akun                                   |    `debit` |   `credit` | `net_asset_class`  | `restricted_fund_id`  |
| :-------- | :------------------------------------- | ---------: | ---------: | :----------------- | :-------------------- |
| `1`       | `5-1200` Beban Pembangunan             | `20000000` |        `0` | `WITH_RESTRICTION` | `DANA-PEMBANGUNAN-01` |
| `2`       | `1-1300` Bank Dana Terikat Pembangunan |        `0` | `20000000` | -                  | `DANA-PEMBANGUNAN-01` |

**Dampak ke Neraca Saldo (kumulatif)**: Saldo `1-1300` turun menjadi Debit Rp 30.000.000, `5-1200` Debit Rp 20.000.000. Total Debit = Kredit = Rp 60.000.000.

---

## Skenario 4: Pembayaran Honor _(ILUSTRASI — PERLU VERIFIKASI AKUNTAN)_

**Deskripsi**: Pembayaran honor narasumber kegiatan pembinaan sebesar Rp 5.000.000 dari Bank Operasional Yayasan (tanpa pembatasan). _(PPh 21 diabaikan di Fase 4, ditangani di Fase 6.)_

**Tabel `financial_transactions`**

| Kolom                  | Nilai                               |
| :--------------------- | :---------------------------------- |
| `txn_no`               | `TRX-2026-00004`                    |
| `type`                 | `EXPENSE`                           |
| `cash_bank_account_id` | Bank Operasional Yayasan (`1-1200`) |
| `category_id`          | Honorarium Narasumber (`5-2100`)    |
| `net_asset_class`      | `WITHOUT_RESTRICTION`               |
| `amount`               | `5000000`                           |
| `status`               | `POSTED`                            |

**Tabel `journal_entries` & `journal_lines`** (`entry_no = JRN-2026-00004`, `source = TRANSACTION`, `status = POSTED`)

| `line_no` | Akun                              |   `debit` |  `credit` | `net_asset_class`     |
| :-------- | :-------------------------------- | --------: | --------: | :-------------------- |
| `1`       | `5-2100` Beban Honorarium         | `5000000` |       `0` | `WITHOUT_RESTRICTION` |
| `2`       | `1-1200` Bank Operasional Yayasan |       `0` | `5000000` | -                     |

**Dampak ke Neraca Saldo (kumulatif)**: `5-2100` Debit +Rp 5.000.000, `1-1200` Kredit Rp 5.000.000 (neto; lihat transfer pada Skenario 5). Total mutasi Debit = Kredit = Rp 85.000.000 (atau saldo akun seimbang).

---

## Skenario 5: Transfer Antar Kas dan Bank _(ILUSTRASI — PERLU VERIFIKASI AKUNTAN)_

**Deskripsi**: Setor tunai Rp 3.000.000 dari `1-1100` Kas Operasional Tunai ke `1-1200` Bank Operasional Yayasan.

**Tabel `financial_transactions`**

| Kolom                  | Nilai                               |
| :--------------------- | :---------------------------------- |
| `txn_no`               | `TRX-2026-00005`                    |
| `type`                 | `TRANSFER`                          |
| `cash_bank_account_id` | Kas Operasional Tunai (`1-1100`)    |
| `counter_account_id`   | Bank Operasional Yayasan (`1-1200`) |
| `amount`               | `3000000`                           |
| `status`               | `POSTED`                            |

**Tabel `journal_entries` & `journal_lines`** (`entry_no = JRN-2026-00005`, `source = TRANSACTION`, `status = POSTED`)

| `line_no` | Akun                              |   `debit` |  `credit` | `net_asset_class` |
| :-------- | :-------------------------------- | --------: | --------: | :---------------- |
| `1`       | `1-1200` Bank Operasional Yayasan | `3000000` |       `0` | -                 |
| `2`       | `1-1100` Kas Operasional Tunai    |       `0` | `3000000` | -                 |

**Dampak ke Neraca Saldo (kumulatif)**: `1-1100` menjadi Debit Rp 7.000.000; `1-1200` menjadi Kredit bersih Rp 2.000.000 (sebelum saldo awal kas bank). Total saldo Debit semua akun = Total saldo Kredit semua akun = Rp 62.000.000 (neto sebelum void).

---

## Skenario 6: Void Lewat Jurnal Pembalik _(ILUSTRASI — PERLU VERIFIKASI AKUNTAN)_

**Deskripsi**: Transaksi `TRX-2026-00004` (Pembayaran Honor Rp 5.000.000) dibatalkan setelah terposting karena salah nomor rekening. Baris lama TIDAK diubah/dihapus; sistem menandai transaksi dan `JRN-2026-00004` berstatus `VOID` (khusus kolom status oleh trigger/aturan terkendali atau tetap terbaca dengan `reverses_entry_id`) serta membuat jurnal pembalik `REVERSAL`.

**Tabel `financial_transactions`**

| Kolom         | Nilai                                                |
| :------------ | :--------------------------------------------------- |
| `txn_no`      | `TRX-2026-00004` (baris eksisting)                   |
| `status`      | `VOID`                                               |
| `void_reason` | `"Kesalahan input pembayaran honor, diganti ulang."` |

**Tabel `journal_entries` & `journal_lines`** (`entry_no = JRN-2026-00006`, `source = REVERSAL`, `reverses_entry_id = JRN-2026-00004`, `status = POSTED`)

| `line_no` | Akun                              |   `debit` |  `credit` | `net_asset_class`     |
| :-------- | :-------------------------------- | --------: | --------: | :-------------------- |
| `1`       | `1-1200` Bank Operasional Yayasan | `5000000` |       `0` | -                     |
| `2`       | `5-2100` Beban Honorarium         |       `0` | `5000000` | `WITHOUT_RESTRICTION` |

**Dampak ke Neraca Saldo (kumulatif)**: Saldo `5-2100` kembali ke Rp 0; saldo `1-1200` menjadi Debit Rp 3.000.000 (dari transfer Skenario 5). Total saldo Debit akun = Kredit akun = Rp 60.000.000.

---

## Skenario 7: Pelepasan Pembatasan Dana Saat Dipakai _(ILUSTRASI — PERLU VERIFIKASI AKUNTAN)_

**Deskripsi**: Sehubungan penggunaan dana pembangunan termin 1 Rp 20.000.000 pada Skenario 3 (`PURPOSE_MET`), dicatat baris `restriction_releases` yang menghasilkan jurnal reklasifikasi ISAK 35 (`source = RELEASE`) dari Aset Neto Dengan Pembatasan ke Tanpa Pembatasan.

**Tabel `restriction_releases`**

| Kolom                | Nilai                 |
| :------------------- | :-------------------- |
| `restricted_fund_id` | `DANA-PEMBANGUNAN-01` |
| `amount`             | `20000000`            |
| `reason`             | `PURPOSE_MET`         |
| `transaction_id`     | `TRX-2026-00003`      |

**Tabel `journal_entries` & `journal_lines`** (`entry_no = JRN-2026-00007`, `source = RELEASE`, `status = POSTED`)

| `line_no` | Akun                                                 |    `debit` |   `credit` | `net_asset_class`     | `restricted_fund_id`  |
| :-------- | :--------------------------------------------------- | ---------: | ---------: | :-------------------- | :-------------------- |
| `1`       | `5-9100` Reklasifikasi Pelepasan Pembatasan (Keluar) | `20000000` |        `0` | `WITH_RESTRICTION`    | `DANA-PEMBANGUNAN-01` |
| `2`       | `4-2100` Reklasifikasi Pelepasan Pembatasan (Masuk)  |        `0` | `20000000` | `WITHOUT_RESTRICTION` | -                     |

**Dampak ke Neraca Saldo (kumulatif)**: Dana terikat tersisa Rp 10.000.000 (pendapatan terikat Rp 50 jt dikurangi pengeluaran/pelepasan sesuai definisi saldo `restricted_funds`, lihat catatan verifikasi akuntan); Total Debit = Kredit Neraca Saldo = Rp 80.000.000.

---

## Skenario 8: Kegiatan Sosial Tanpa Pengeluaran dengan Donasi Non-Kas _(ILUSTRASI — PERLU VERIFIKASI AKUNTAN)_

**Deskripsi**: Donatur menyerahkan paket sembako senilai wajar estimasi Rp 8.000.000 (tanpa aliran kas masuk/keluar) untuk santunan warga.

- **Sub-kasus 8a (`is_recognized = true`)**: Nilai wajar dapat diukur andal sehingga diakui di pembukuan (`in_kind_donations.is_recognized = true`).
  - Jurnal pengakuan awal (`entry_no = JRN-2026-00008`, `source = MANUAL`/`IN_KIND`):
    | `line_no` | Akun                                        |   `debit` |  `credit` | `net_asset_class`     |
    | :-------- | :------------------------------------------ | --------: | --------: | :-------------------- |
    | `1`       | `1-1400` Persediaan Barang Donasi / Non-Kas | `8000000` |       `0` | -                     |
    | `2`       | `4-1300` Pendapatan Donasi Non-Kas          |       `0` | `8000000` | `WITHOUT_RESTRICTION` |
  - _(Jika langsung disalurkan habis saat kegiatan sosial, dapat dicatat jurnal penyaluran `DR 5-1300 Beban Penyaluran Donasi Non-Kas` 8.000.000 / `CR 1-1400 Persediaan Barang Donasi` 8.000.000 — metode pencatatan langsung vs persediaan **PERLU VERIFIKASI AKUNTAN**.)_
- **Sub-kasus 8b (`is_recognized = false`)**: Bantuan barang/jasa relawan dicatat pada `in_kind_donations` (`is_recognized = false`, `journal_entry_id = NULL`) hanya untuk pengungkapan di CaLK, sehingga tidak membentuk `journal_entries` dan berdampak Rp 0 terhadap Neraca Saldo.

**Dampak ke Neraca Saldo Akhir (Gabungan Skenario 1 s.d. 8a)**:

| Kode      | Akun                                        |     Debit (Neto) |    Kredit (Neto) |
| :-------- | :------------------------------------------ | ---------------: | ---------------: |
| `1-1100`  | Kas Operasional Tunai                       |      `7.000.000` |              `0` |
| `1-1200`  | Bank Operasional Yayasan                    |      `3.000.000` |              `0` |
| `1-1300`  | Bank Dana Terikat Pembangunan               |     `30.000.000` |              `0` |
| `1-1400`  | Persediaan Barang Donasi / Non-Kas          |      `8.000.000` |              `0` |
| `4-1100`  | Pendapatan Donasi Tanpa Pembatasan          |              `0` |     `10.000.000` |
| `4-1200`  | Pendapatan Donasi Dengan Pembatasan         |              `0` |     `50.000.000` |
| `4-1300`  | Pendapatan Donasi Non-Kas                   |              `0` |      `8.000.000` |
| `4-2100`  | Reklasifikasi Pelepasan Pembatasan (Masuk)  |              `0` |     `20.000.000` |
| `5-1200`  | Beban Pembangunan                           |     `20.000.000` |              `0` |
| `5-2100`  | Beban Honorarium (setelah Void)             |              `0` |              `0` |
| `5-9100`  | Reklasifikasi Pelepasan Pembatasan (Keluar) |     `20.000.000` |              `0` |
| **TOTAL** | **NERACA SALDO SEIMBANG**                   | **`88.000.000`** | **`88.000.000`** |

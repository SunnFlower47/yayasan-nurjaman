# 0042 — Sub-fase 4b: Transaksi Operasional, Pihak Terkait & Approval Berjenjang

- **Tanggal**: 2026-12-05
- **Fase**: Fase 4 — Keuangan Inti ISAK 35 (Sub-fase 4b)
- **Lingkup**: Migrasi `20261205120000_fase_4b_transactions_parties_approval` (`parties`, `transaction_categories`, `financial_transactions`, `transaction_attachments`, `approval_policies`, `approval_requests`, `approval_actions`), trigger integritas lampiran privat + kekebalan `POSTED`/`VOID` + append-only `approval_actions` + anti self-approval PostgreSQL, 5 izin granular & kategori bawaan DRAFT, service + UI lengkap (`/admin/keuangan/transaksi`, `/pihak`, `/kategori`, `/kebijakan-approval`, `/admin/keuangan/lampiran/[assetId]`), serta tes integrasi.
- **Alasan**: Menyediakan pencatatan transaksi pemasukan/pengeluaran/transfer yang otomatis menghasilkan jurnal seimbang, menyimpan bukti lampiran secara privat, mengenkripsi NPWP/NIK pihak, serta menegakkan pemisahan tugas approval berjenjang.
- **Catatan Arsitektur**: Kolom `project_id` tetap nullable tanpa FK (ditunda ke Fase 5), dan `restricted_fund_id` akan dihubungkan ke `restricted_funds` di Sub-fase 4c.

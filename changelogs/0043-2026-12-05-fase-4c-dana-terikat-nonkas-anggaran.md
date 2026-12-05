# 0043 — Sub-fase 4c: Dana Terikat, Donasi Non-Kas, Anggaran & Uji 8 Skenario ISAK 35

- **Tanggal**: 2026-12-05
- **Fase**: Fase 4 — Keuangan Inti ISAK 35 (Sub-fase 4c & Penutup Fase 4)
- **Lingkup**: Migrasi `20261205180000_fase_4c_funds_inkind_budgets` (`restricted_funds`, `restriction_releases`, `in_kind_donations`, `budget_versions`, `budget_lines`, FK `restricted_fund_id` ke `financial_transactions` & `journal_lines`, trigger kunci anggaran `APPROVED`/`SUPERSEDED`), 4 izin granular baru, kalkulasi dinamis saldo dana terikat & pagu-vs-realisasi dari `journal_lines`, UI `/admin/keuangan/{dana-terikat,donasi-non-kas,anggaran}`, pembaruan `MASTER-PLAN.md` + `03-anggota-dan-keuangan.md`, tes integrasi lengkap 8 skenario `13-scenarios.md` (Neraca Saldo tepat Rp 88.000.000), serta tes E2E Fase 4 terisolasi.
- **Alasan**: Melengkapi manajemen dana terikat sesuai ISAK 35, pencatatan donasi non-kas (diakui di neraca maupun pengungkapan CaLK), penyusunan revisi anggaran terkunci, dan memverifikasi seluruh invarian akuntansi secara end-to-end.
- **Catatan**: Seluruh aturan akuntansi spesifik (reklasifikasi `5-9100`/`4-2100`, definisi sisa saldo dana, pengakuan donasi non-kas) ditandai `PERLU VERIFIKASI AKUNTAN`. Kolom `project_id` dibiarkan nullable tanpa FK untuk Fase 5.

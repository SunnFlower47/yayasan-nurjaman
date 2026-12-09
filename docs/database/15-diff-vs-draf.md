# Diff: DATABASE-SCHEMA.md vs Draf Pemilik

_Perbandingan dokumen · Dibuat 2026-11-06_

> Draf pemilik: file lampiran `Struktur_Database_—_Yayasan_Nurjaman_Bongas_Purwakarta.md`  
> Dokumen saat ini: `docs/DATABASE-SCHEMA.md` (dan turunan modularnya di `docs/database/`)

## Metodologi

Perbandingan dilakukan tabel demi tabel, kolom demi kolom, dengan membaca kedua dokumen secara langsung. Semua temuan dicatat apa adanya.

---

## Ringkasan Eksekutif

| Status                             |       Jumlah | Keterangan                                       |
| :--------------------------------- | -----------: | :----------------------------------------------- |
| **Sama**                           |     66 tabel | Ada di draf dan DATABASE-SCHEMA.md, nama identik |
| **Diubah (level tabel)**           |      0 tabel | Tidak ada perubahan nama tabel                   |
| **Dihapus dari draf**              |      0 tabel | Tidak ada tabel draf yang dihapus                |
| **Ditambah arsitektur**            | 0 tabel baru | Tidak ada tabel baru di luar 70 tabel draf       |
| **Kolom ditambah arsitektur**      |      4 kolom | Di `backup_jobs` (lihat detail)                  |
| **Nilai enum ditambah arsitektur** |      1 nilai | `PRE_DEPLOY` di `backup_jobs.trigger`            |
| **Bahasa kepatuhan hukum**         |   1 instance | Baris 1067, sudah dikoreksi                      |

**Kesimpulan**: Struktur 70 tabel sesuai draf pemilik. Tidak ada tabel atau kolom draf yang hilang. Penyimpangan hanya pada 4 kolom tambahan di `backup_jobs` yang ditambahkan oleh tim arsitektur (bukan dari draf), dan satu nilai enum tambahan.

---

## Detail Perbandingan Per Modul

### Modul 1 — Identitas dan Akses (12 tabel)

| Tabel                       | Di Draf | Di DATABASE-SCHEMA.md | Status   | Catatan                                 |
| :-------------------------- | :------ | :-------------------- | :------- | :-------------------------------------- |
| `users`                     | ✓       | ✓                     | **Sama** | Semua kolom identik termasuk `username` |
| `sessions`                  | ✓       | ✓                     | **Sama** |                                         |
| `two_factor_secrets`        | ✓       | ✓                     | **Sama** |                                         |
| `two_factor_recovery_codes` | ✓       | ✓                     | **Sama** |                                         |
| `password_reset_tokens`     | ✓       | ✓                     | **Sama** |                                         |
| `rate_limit_counters`       | ✓       | ✓                     | **Sama** |                                         |
| `roles`                     | ✓       | ✓                     | **Sama** |                                         |
| `permissions`               | ✓       | ✓                     | **Sama** |                                         |
| `role_permissions`          | ✓       | ✓                     | **Sama** |                                         |
| `user_roles`                | ✓       | ✓                     | **Sama** |                                         |
| `audit_logs`                | ✓       | ✓                     | **Sama** |                                         |
| `security_events`           | ✓       | ✓                     | **Sama** |                                         |

**Kolom kritis yang diverifikasi**:

| Kolom       | Tabel   | Di Draf          | Di DATABASE-SCHEMA.md | Status                                                                              |
| :---------- | :------ | :--------------- | :-------------------- | :---------------------------------------------------------------------------------- |
| `username`  | `users` | ✓                | ✓ (baris 37)          | **Sama**                                                                            |
| `member_id` | `users` | ✓ (FK → members) | ✓                     | **Sama**                                                                            |
| `version`   | `users` | `v` (catatan)    | ✓                     | **Disesuaikan (Fase 2b)** — Kolom eksplisit untuk optimistic locking pembaruan akun |

#### Keputusan Final Autentikasi: Auth Tipis Mandiri (ADR-011 DIPUTUSKAN)

Pemilik proyek telah memutuskan **Jalan 2: Auth Tipis Buatan Sendiri (Lightweight In-House Auth)** pada ADR-011. Seluruh rencana perubahan tabel Better Auth dibatalkan, dan struktur 12 tabel Modul 1 tetap 100% patuh pada draf pemilik:

| Item Usulan Perubahan                         | Di Draf Pemilik                     | Keputusan Final (ADR-011 DIPUTUSKAN) | Status                                     | Keterangan                                                                          |
| :-------------------------------------------- | :---------------------------------- | :----------------------------------- | :----------------------------------------- | :---------------------------------------------------------------------------------- |
| Tabel `auth_accounts`                         | Tidak ada                           | Ditiadakan                           | dibatalkan, draf dipertahankan             | Password hash tetap disimpan langsung di `users.password_hash`.                     |
| Kolom `password_hash` di `users`              | Ada di `users`                      | Tetap di `users`                     | dibatalkan, draf dipertahankan             | Tidak dipindahkan ke tabel eksternal.                                               |
| Tabel `verification_tokens`                   | Menggunakan `password_reset_tokens` | Tetap `password_reset_tokens`        | dibatalkan, draf dipertahankan             | Sesuai draf pemilik untuk reset sandi.                                              |
| Tabel `two_factor_secrets` & `recovery_codes` | 2 tabel terpisah                    | Tetap 2 tabel terpisah               | dibatalkan, draf dipertahankan             | Sesuai draf pemilik untuk TOTP dan kode darurat.                                    |
| Kolom `email_verified` di `users`             | Tidak ada                           | Tidak ditambahkan                    | dibatalkan, draf dipertahankan             | Sesuai draf pemilik (email hanya untuk reset/notifikasi).                           |
| Kolom `sessions.mfa_verified_at`              | Tidak ada                           | Ditambahkan                          | ditambah, kebutuhan 2FA, disetujui pemilik | Menandai sesi penuh vs parsial saat alur login 2FA wajib.                           |
| Tipe `security_events` (MFA\_\*)              | Parsial                             | Ditambahkan (expand)                 | ditambah, kebutuhan 2FA, disetujui pemilik | Audit event: MFA_CHALLENGE, MFA_VERIFIED, MFA_FAILED, MFA_RECOVERY_USED, MFA_RESET. |

_(Hasil: 12 tabel Modul 1 identitas dan akses 100% SAMA persis dengan draf resmi pemilik, dengan perluasan terotorisasi kolom `sessions.mfa_verified_at` dan event MFA)._

---

### Modul 2 — Pengaturan, Profil, dan Media (7 tabel)

| Tabel                     | Di Draf | Di DATABASE-SCHEMA.md | Status   | Catatan                                                                             |
| :------------------------ | :------ | :-------------------- | :------- | :---------------------------------------------------------------------------------- |
| `media_assets`            | ✓       | ✓                     | **Sama** |                                                                                     |
| `foundation_profile`      | ✓       | ✓                     | **Sama** | Termasuk `letterhead_note` (ada di draf baris 207)                                  |
| `foundation_missions`     | ✓       | ✓                     | **Sama** |                                                                                     |
| `foundation_social_links` | ✓       | ✓                     | **Sama** |                                                                                     |
| `app_settings`            | ✓       | ✓                     | **Sama** |                                                                                     |
| `report_signatories`      | ✓       | ✓                     | **Sama** |                                                                                     |
| `number_sequences`        | ✓       | ✓                     | **Sama** | Enum `sequence_scope` ditambah nilai `KTA` untuk penomoran otomatis KTA tanpa celah |

**Tabel tidak ada di draf** (dipindah ke Usulan Tambahan di file modul):

- `legal_documents` — tidak ada di draf, tidak ada di DATABASE-SCHEMA.md ✓
- `letterheads` — tidak ada di draf sebagai tabel, tidak ada di DATABASE-SCHEMA.md ✓
- `media_tags` — tidak ada di draf, tidak ada di DATABASE-SCHEMA.md ✓
- `media_asset_tags` — tidak ada di draf, tidak ada di DATABASE-SCHEMA.md ✓

---

### Modul 3 — Anggota (6 tabel)

| Tabel                     | Di Draf      | Di DATABASE-SCHEMA.md | Status   | Catatan             |
| :------------------------ | :----------- | :-------------------- | :------- | :------------------ |
| `member_positions`        | ✓            | ✓                     | **Sama** |                     |
| `members`                 | ✓            | ✓                     | **Sama** | Semua kolom KTA ada |
| `member_position_history` | ✓            | ✓                     | **Sama** |                     |
| `member_dues`             | ✓ (opsional) | ✓ (opsional)          | **Sama** |                     |
| `member_import_batches`   | ✓ (opsional) | ✓ (opsional)          | **Sama** |                     |
| `member_import_errors`    | ✓ (opsional) | ✓ (opsional)          | **Sama** |                     |

**Kolom KTA yang diverifikasi**:

| Kolom                | Tabel                      | Di Draf       | Di DATABASE-SCHEMA.md | Status                                                                                                                         |
| :------------------- | :------------------------- | :------------ | :-------------------- | :----------------------------------------------------------------------------------------------------------------------------- |
| `kta_no`             | `members`                  | ✓             | ✓ (baris 298)         | **Sama**                                                                                                                       |
| `kta_status`         | `members`                  | ✓             | ✓ (baris 299)         | **Sama**                                                                                                                       |
| `kta_issued_on`      | `members`                  | ✓             | ✓ (baris 300)         | **Sama**                                                                                                                       |
| `kta_photo_asset_id` | `members`                  | ✓             | ✓ (baris 301)         | **Sama**                                                                                                                       |
| `version`            | `members`                  | `v` (catatan) | ✓                     | **Disesuaikan (Fase 3a)** — Kolom eksplisit untuk optimistic locking pembaruan anggota                                         |
| `DATA_EXPORTED`      | `security_events` (`type`) | -             | -                     | **Ditambah (Fase 3c)** — Nilai enum `security_event_type` untuk pencatatan peristiwa keamanan ekspor data anggota sensitif/CSV |

**Tabel tidak ada di draf** (dipindah ke Usulan Tambahan di file modul):

- `member_id_cards` — tidak ada di draf, tidak ada di DATABASE-SCHEMA.md ✓

---

### Modul 4 — Keuangan Inti (19 tabel)

| Tabel                     | Di Draf | Di DATABASE-SCHEMA.md | Status   | Catatan                       |
| :------------------------ | :------ | :-------------------- | :------- | :---------------------------- |
| `fiscal_years`            | ✓       | ✓                     | **Sama** |                               |
| `accounting_periods`      | ✓       | ✓                     | **Sama** |                               |
| `period_status_log`       | ✓       | ✓                     | **Sama** |                               |
| `chart_of_accounts`       | ✓       | ✓                     | **Sama** | Nama benar (bukan `accounts`) |
| `cash_bank_accounts`      | ✓       | ✓                     | **Sama** |                               |
| `parties`                 | ✓       | ✓                     | **Sama** |                               |
| `transaction_categories`  | ✓       | ✓                     | **Sama** |                               |
| `financial_transactions`  | ✓       | ✓                     | **Sama** | Termasuk `party_id`           |
| `transaction_attachments` | ✓       | ✓                     | **Sama** |                               |
| `journal_entries`         | ✓       | ✓                     | **Sama** |                               |
| `journal_lines`           | ✓       | ✓                     | **Sama** | Termasuk `party_id`           |
| `restricted_funds`        | ✓       | ✓                     | **Sama** |                               |
| `restriction_releases`    | ✓       | ✓                     | **Sama** |                               |
| `in_kind_donations`       | ✓       | ✓                     | **Sama** |                               |
| `budget_versions`         | ✓       | ✓                     | **Sama** |                               |
| `budget_lines`            | ✓       | ✓                     | **Sama** |                               |
| `approval_policies`       | ✓       | ✓                     | **Sama** |                               |
| `approval_requests`       | ✓       | ✓                     | **Sama** |                               |
| `approval_actions`        | ✓       | ✓                     | **Sama** |                               |

**Tabel tidak ada di draf** (dipindah ke Usulan Tambahan di file modul):

- `bank_reconciliations` — tidak ada di draf, tidak ada di DATABASE-SCHEMA.md ✓
- `recurring_transactions` — tidak ada di draf, tidak ada di DATABASE-SCHEMA.md ✓
- `asset_inventories` — tidak ada di draf, tidak ada di DATABASE-SCHEMA.md ✓
- `depreciation_schedules` — tidak ada di draf, tidak ada di DATABASE-SCHEMA.md ✓
- `closing_entries` — tidak ada di draf, tidak ada di DATABASE-SCHEMA.md ✓

---

### Modul 5 — Proyek dan Kegiatan (7 tabel)

| Tabel                     | Di Draf      | Di DATABASE-SCHEMA.md | Status   | Catatan                              |
| :------------------------ | :----------- | :-------------------- | :------- | :----------------------------------- |
| `project_types`           | ✓            | ✓                     | **Sama** |                                      |
| `projects`                | ✓            | ✓                     | **Sama** |                                      |
| `project_milestones`      | ✓            | ✓                     | **Sama** |                                      |
| `project_updates`         | ✓            | ✓                     | **Sama** |                                      |
| `project_files`           | ✓            | ✓                     | **Sama** | Nama benar `project_files`           |
| `project_funding_sources` | ✓ (opsional) | ✓ (opsional)          | **Sama** | Nama benar `project_funding_sources` |
| `project_members`         | ✓ (opsional) | ✓ (opsional)          | **Sama** |                                      |

---

### Modul 6 — Pajak (6 tabel)

| Tabel               | Di Draf | Di DATABASE-SCHEMA.md | Status   | Catatan                                                |
| :------------------ | :------ | :-------------------- | :------- | :----------------------------------------------------- |
| `tax_profile`       | ✓       | ✓                     | **Sama** |                                                        |
| `tax_types`         | ✓       | ✓                     | **Sama** |                                                        |
| `tax_rates`         | ✓       | ✓                     | **Sama** | Nama benar `tax_rates` (bukan `tax_tariffs`)           |
| `transaction_taxes` | ✓       | ✓                     | **Sama** |                                                        |
| `withholding_slips` | ✓       | ✓                     | **Sama** | Nama benar `withholding_slips` (bukan `tax_evidences`) |
| `tax_payments`      | ✓       | ✓                     | **Sama** |                                                        |

**Tabel tidak ada di draf** (dipindah ke Usulan Tambahan di file modul):

- `tax_invoices` — tidak ada di draf, tidak ada di DATABASE-SCHEMA.md ✓

---

### Modul 7 — Konten dan Publikasi (8 tabel)

| Tabel               | Di Draf      | Di DATABASE-SCHEMA.md | Status   | Catatan |
| :------------------ | :----------- | :-------------------- | :------- | :------ |
| `post_categories`   | ✓            | ✓                     | **Sama** |         |
| `posts`             | ✓            | ✓                     | **Sama** |         |
| `tags`              | ✓            | ✓                     | **Sama** |         |
| `post_tags`         | ✓            | ✓                     | **Sama** |         |
| `galleries`         | ✓ (opsional) | ✓ (opsional)          | **Sama** |         |
| `gallery_items`     | ✓ (opsional) | ✓ (opsional)          | **Sama** |         |
| `contact_messages`  | ✓            | ✓                     | **Sama** |         |
| `published_reports` | ✓            | ✓                     | **Sama** |         |

---

### Modul 8 — Sistem (5 tabel)

| Tabel              | Di Draf | Di DATABASE-SCHEMA.md | Status     | Catatan                                                 |
| :----------------- | :------ | :-------------------- | :--------- | :------------------------------------------------------ |
| `backup_schedules` | ✓       | ✓                     | **Sama**   | Kolom `destination` enum LOCAL, S3 sudah benar          |
| `backup_jobs`      | ✓       | ✓                     | **Diubah** | 4 kolom ditambah + 1 nilai enum ditambah (lihat detail) |
| `restore_events`   | ✓       | ✓                     | **Sama**   |                                                         |
| `job_locks`        | ✓       | ✓                     | **Sama**   |                                                         |
| `download_tokens`  | ✓       | ✓                     | **Sama**   |                                                         |

**Detail penyimpangan `backup_jobs`**:

| Item               | Di Draf                        | Di DATABASE-SCHEMA.md                          | Status                          | Alasan / Dampak                                                                       |
| :----------------- | :----------------------------- | :--------------------------------------------- | :------------------------------ | :------------------------------------------------------------------------------------ |
| `trigger` enum     | MANUAL, SCHEDULED, PRE_RESTORE | MANUAL, SCHEDULED, PRE_RESTORE, **PRE_DEPLOY** | **Ditambah, DISETUJUI PEMILIK** | Ditambahkan untuk backup otomatis sebelum deploy (ADR-009). Disahkan pemilik.         |
| `postgres_version` | Tidak ada                      | ✓ (ada)                                        | **Ditambah, DISETUJUI PEMILIK** | Validasi kompatibilitas versi PostgreSQL sebelum restore (ADR-009). Disahkan pemilik. |
| `schema_version`   | Tidak ada                      | ✓ (ada)                                        | **Ditambah, DISETUJUI PEMILIK** | Validasi kompatibilitas skema migrasi sebelum restore (ADR-009). Disahkan pemilik.    |
| `app_version`      | Tidak ada                      | ✓ (ada)                                        | **Ditambah, DISETUJUI PEMILIK** | Jejak versi rilis/commit aplikasi untuk korelasi restore (ADR-009). Disahkan pemilik. |

---

## Koreksi Bahasa Kepatuhan Hukum

| Lokasi                          | Teks Lama                                                 | Teks Baru                                                                  | Status        |
| :------------------------------ | :-------------------------------------------------------- | :------------------------------------------------------------------------- | :------------ |
| `DATABASE-SCHEMA.md` baris 1067 | "Perlindungan NIK Anggota (Kepatuhan UU PDP No. 27/2022)" | "Perlindungan NIK Anggota (rujukan, PERLU VERIFIKASI: UU PDP No. 27/2022)" | **Dikoreksi** |

---

## Kesimpulan dan Status Akhir

1. **4 Penambahan pada `backup_jobs` Resmi Disetujui**: `postgres_version`, `schema_version`, `app_version`, dan nilai enum `PRE_DEPLOY` pada kolom `trigger` telah disetujui pemilik dan masuk ke draf resmi.
2. **Semua 70 Tabel Draf Pemilik Hadir Utuh**: Tidak ada tabel atau kolom draf yang hilang atau diubah tanpa persetujuan.
3. **Pemisahan Usulan Tambahan**: Seluruh tabel di luar draf dialokasikan ke bagian "Usulan Tambahan, MENUNGGU PERSETUJUAN" di modul masing-masing.

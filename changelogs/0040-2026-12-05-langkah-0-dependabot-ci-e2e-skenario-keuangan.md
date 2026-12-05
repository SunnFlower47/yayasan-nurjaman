# Changelog 0040 — Langkah 0 Fase 4: Dependabot, Perbaikan Seed CI, E2E Cleanup & 8 Skenario Keuangan

- **Tanggal**: 2026-12-05
- **Tipe**: Chore / Fix / Docs (`feat/fase-4-keuangan`)
- **Lingkup**: Langkah 0a, 0b, 0c sebelum implementasi Fase 4a.

## Ringkasan Perubahan

1. **Dependabot & Perbaikan CI (Langkah 0a)**:
   - Menambahkan pengelompokan mingguan (`npm-minor-and-patch`) dan mempertahankan `open-pull-requests-limit: 5` serta pengecualian mayor `next` dan `eslint-config-next` di `.github/dependabot.yml`.
   - Memperbaiki `.github/workflows/ci.yml` di branch aktif: menambahkan `pnpm prisma generate` dan variabel lingkungan uji CI (`INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`) agar langkah `Seed Database` berhasil saat CI PostgreSQL masih kosong (penyebab kegagalan run `main` terbaru dan PR Dependabot `lucide-react`, `postcss`, `@vitejs/plugin-react`).
2. **Stabilitas Format & Cleanup E2E (Langkah 0b)**:
   - Menambahkan `.gitattributes` (`* text=auto eol=lf`) agar checkout Git di Windows tidak memicu selisih CRLF terhadap Prettier `lf`.
   - Memperbaiki urutan penghapusan dan penanganan penulisan terlambat pada `cleanupE2eUsersByUsernames` di `tests/e2e/helpers/user-e2e-db.ts` agar tidak terjadi pelanggaran FK `security_events_user_id_fkey` saat test selesai.
3. **Skenario Keuangan Inti (Langkah 0c)**:
   - Menulis ulang `docs/database/13-scenarios.md` berisi 8 skenario keuangan ISAK 35 (`ILUSTRASI — PERLU VERIFIKASI AKUNTAN`) lengkap dengan baris `financial_transactions`, `journal_entries`, `journal_lines`, serta dampak Neraca Saldo (Rp 88.000.000 Debit = Kredit).

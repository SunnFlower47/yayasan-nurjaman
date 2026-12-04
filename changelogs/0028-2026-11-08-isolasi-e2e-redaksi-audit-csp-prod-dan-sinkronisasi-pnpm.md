# Changelog 0028: Isolasi E2E Port Mandiri, Redaksi Audit Dinormalisasi, CSP Produksi Tanpa Skema Eksternal, dan Sinkronisasi Versi pnpm

- **Tanggal**: 2026-11-08
- **Tipe**: Fix / Hardening / Quality / CI
- **Penulis**: AI Pair Programmer
- **Fase**: Langkah 0 (Persiapan Fase 2a)

---

## 1. Konteks & Latar Belakang

Sebelum memulai implementasi FASE 2a (Profil Yayasan dan Unggah Media), serangkaian perbaikan kecil dan verifikasi fondasi (Langkah 0) wajib diselesaikan dan dibuktikan:

1. Pengujian E2E Playwright sebelumnya mengalami flakiness karena `reuseExistingServer: true` memakai server pengembangan port 3000 dan mengubah akun `admin` bersama.
2. Fungsi redaksi audit `redact.ts` menggunakan pencocokan parsial substring sehingga kunci boolean `mustChangePassword` ikut tersamar menjadi `"[REDACTED]"`.
3. Header Content-Security-Policy (CSP) di lingkungan produksi masih memuat skema eksternal `https:` pada `img-src` yang perlu dihapus dan didokumentasikan di ADR-007.
4. Pipeline CI di GitHub Actions pada pull request Dependabot mengalami kegagalan karena workflow tidak menyediakan container service PostgreSQL untuk tes integrasi serta Dependabot mengajukan versi aksi GitHub yang tidak valid.
5. Versi pnpm belum tersinkronisasi seragam antara `packageManager` di `package.json`, `Dockerfile`, dan `.github/workflows/ci.yml`.

---

## 2. Rincian Perubahan

### a. Isolasi Pengujian E2E Playwright

- Memperbarui `playwright.config.ts`:
  - Mengubah port server pengujian terisolasi ke port `3100` dengan `reuseExistingServer: false`.
  - Mengarahkan `DATABASE_URL` ke database pengujian khusus `yayasan_e2e_db`.
- Membuat helper `tests/e2e/helpers/test-user.ts`:
  - Menyediakan `setupIsolatedTestUser` dan `cleanupIsolatedTestUser`.
  - Setiap pengujian menggunakan akun khusus `e2e_test_user` dan membersihkannya tanpa mengubah atau merusak akun `admin` bawaan pengembangan.
  - Mendukung eksekusi terisolasi langsung pada container Docker produksi (`yayasan_postgres_prod`) saat pengujian dilakukan terhadap target `https://localhost`.
- Pembuktian: 14 tes E2E lulus 100% dan akun `admin` di `yayasan_db` terbukti tetap utuh dengan stempel waktu dan status yang tidak berubah.

### b. Redaksi Audit Dinormalisasi (`redact.ts`)

- Menulis ulang `src/modules/audit/helpers/redact.ts`:
  - Pencocokan kunci dinormalisasi persis (`toLowerCase().replace(/[-_]/g, "")`).
  - Memasukkan `mustchangepassword` ke dalam `SAFE_ALLOWLIST` sehingga nilai boolean tetap tercatat.
  - Mendaftarkan kunci sensitif ke dalam `SENSITIVE_KEY_DENYLIST` (`password`, `passwordhash`, `secret`, `token`, `totpsecret`, `recoverycode`, `nik`, `accountnumber`).
  - Memotong string panjang tak dikenal di atas 256 karakter menjadi penanda panjang `[STRING (length: N)]`.
  - Menangani objek bersarang dan array secara rekursif.
- Pembuktian: `SELECT action, before, after FROM audit_logs WHERE action = 'auth.change_password'` menghasilkan `before: {"mustChangePassword": true}`, `after: {"mustChangePassword": false}`. Unit test `rbac-audit.test.ts` lulus 7/7 tes.

### c. Pengetatan CSP Produksi & Verifikasi Playwright Prod

- Memperbarui `src/middleware.ts`:
  - Menghapus skema `https:` dari direktif `img-src` menjadi `img-src 'self' data: blob:`.
  - Memperbarui dokumentasi kebijakan di `docs/SECURITY.md` dan addendum ADR-007 di `docs/architecture/04a-adr-fondasi-dan-keamanan.md`.
- Mengompilasi dan menguji container produksi Next.js standalone dengan modul native `argon2`.
- Memverifikasi header CSP asli melalui Caddy:
  - `script-src 'self' 'nonce-...'` (bebas `https:`, `unsafe-eval`, dan `unsafe-inline`).
  - `img-src 'self' data: blob:` (bebas `https:`).
- Menjalankan Playwright terhadap stack produksi `https://localhost`: 0 pelanggaran CSP terdeteksi dan alur form interaktif (masuk, ganti password, 2FA) berjalan sempurna.

### d. Pembenahan Pipeline GitHub Actions CI (`ci.yml`)

- Menambahkan container service PostgreSQL 16 di `.github/workflows/ci.yml`.
- Mengonfigurasi inisialisasi role dengan hak minimal (`db_migrator`, `db_app`).
- Menjalankan tahapan migrasi basis data (`prisma migrate deploy`), seed (`pnpm db:seed`), pengecekan arsitektur berlapis (`check-layers.mjs`), lint ESLint CLI, kompilasi Next.js, dan pemindaian kunci rahasia (`secrets:scan`).
- Menganalisis kegagalan Dependabot PRs (#1 s/d #7) yang disebabkan ketiadaan DB service serta pengajuan versi dependensi fiktif/tidak kompatibel.

### e. Penyeragaman Versi pnpm & Pembuktian Override `deepmerge-ts`

- Menetapkan `"packageManager": "pnpm@12.18.0"` di `package.json`.
- Memperbarui `Dockerfile` menggunakan `corepack prepare pnpm@12.18.0 --activate`.
- Memperbarui `.github/workflows/ci.yml` menggunakan `pnpm/action-setup@v4` dengan versi `12.18.0`.
- Membuktikan override `pnpm-workspace.yaml`:
  - Eksekusi `pnpm why deepmerge-ts` baik di host lokal maupun di dalam container Linux Alpine menghasilkan versi aman `deepmerge-ts@8.0.2`.

---

## 3. Berkas yang Diubah / Dibuat

- `changelogs/0028-2026-11-08-isolasi-e2e-redaksi-audit-csp-prod-dan-sinkronisasi-pnpm.md` (baru)
- `tests/e2e/helpers/test-user.ts` (baru)
- `playwright.config.ts` (diubah)
- `src/modules/audit/helpers/redact.ts` (diubah)
- `src/middleware.ts` (diubah)
- `docs/SECURITY.md` (diubah)
- `docs/architecture/04a-adr-fondasi-dan-keamanan.md` (diubah)
- `package.json` (diubah)
- `Dockerfile` (diubah)
- `.github/workflows/ci.yml` (diubah)
- `tests/unit/rbac-audit.test.ts` (diubah)

---

## 4. Hasil Verifikasi Mutu

- `node scripts/check-layers.mjs`: 0 pelanggaran lapisan arsitektur.
- `pnpm lint`: 0 error, 0 warning (ESLint CLI flat config).
- `pnpm typecheck`: 0 error TypeScript.
- `pnpm secrets:scan`: 154 berkas bersih, 0 rahasia terdeteksi.
- `pnpm format:check`: 100% berkas konsisten dengan Prettier.
- `pnpm audit --prod`: No known vulnerabilities found.
- `pnpm test:e2e`: 14 passed (100% sukses di port 3100 terisolasi).

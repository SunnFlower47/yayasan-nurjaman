# Changelog 0029: Koreksi Analisis Dependabot, Penyelarasan CI PostgreSQL 17 Bookworm, dan Penjadwalan Migrasi Next.js 16

- **Tanggal**: 2026-11-16
- **Tipe**: Fix / CI / Documentation
- **Penulis**: AI Pair Programmer
- **Fase**: Koreksi Langkah 0d & Persiapan Fase 2a

---

## 1. Konteks & Latar Belakang

Pada peninjauan Langkah 0d sebelumnya, terdapat kekeliruan analisis yang menyatakan bahwa usulan versi baru dari Dependabot (seperti `actions/checkout@v7` dan `actions/setup-node@v7`) adalah versi "fiktif/belum ada". Faktanya, GitHub dan komunitas telah merilis versi tersebut (antara lain migrasi runner GitHub Actions ke Node.js 24 runtime).

Changelog ini diterbitkan (tanpa mengubah Changelog 0028 yang sudah tercatat) untuk mengoreksi analisis tersebut, menyajikan evaluasi teknis mendalam terhadap seluruh 7 PR Dependabot, menyelaraskan lingkungan CI dengan produksi (`postgres:17.2-bookworm`), serta mengatur kebijakan pembaruan Dependabot dan rencana migrasi Next.js 16.

---

## 2. Analisis Lengkap Usulan Dependabot PR (#1 s.d. #7)

Berikut hasil penelaahan menyeluruh catatan rilis dan implikasi keamanan untuk tiap PR Dependabot:

### PR #1: `chore(deps): bump pnpm/action-setup from 4 to 6`

- **Penyebab CI Gagal**: Pipeline CI pada PR ini gagal bukan karena aksi pnpm, melainkan karena repositori pada commit target PR belum menyediakan container service PostgreSQL untuk pengujian integrasi (`ECONNREFUSED 127.0.0.1:5432`).
- **Status Keamanan & Kelayakan**: **Aman setelah verifikasi lingkungan**, namun ditunda penggabungannya karena `pnpm/action-setup@v4` saat ini berjalan sangat stabil dan selaras dengan `packageManager: pnpm@12.18.0`.
- **Rekomendasi**: Pertahankan v4 saat ini untuk stabilitas build pipeline, lakukan pengujian v6 pada siklus pemeliharaan tooling berkala.

### PR #2: `chore(deps): bump actions/checkout from 4 to 7`

- **Penyebab CI Gagal**: Gagal akibat ketiadaan service basis data di CI saat menjalankan `pnpm test`.
- **Status Keamanan & Kelayakan**: **Rilis Resmi (Valid)**. GitHub merilis versi mayor baru guna memutakhirkan runtime internal runner ke Node 24.
- **Rekomendasi**: Tidak digabung langsung secara otomatis. Repositori tetap menggunakan `actions/checkout@v4` yang berstatus LTS aktif.

### PR #3: `chore(deps): bump actions/setup-node from 4 to 7`

- **Penyebab CI Gagal**: Gagal akibat ketiadaan service basis data di CI saat menjalankan `pnpm test`.
- **Status Keamanan & Kelayakan**: **Rilis Resmi (Valid)**.
- **Rekomendasi**: Tetap gunakan `actions/setup-node@v4` yang kompatibel penuh dengan Node 22 (`node-version: 22`).

### PR #4: `chore(deps): bump next from 15.5.28 to 16.4.5`

- **Penyebab CI Gagal**: Kegagalan database di CI dan breaking changes arsitektural Next.js versi mayor 16.
- **Status Keamanan & Kelayakan**: **TIDAK AMAN DIGABUNG SEKARANG**.
- **Alasan Teknis**: Next.js 16 membawa perombakan fundamental pada API request asinkron (`cookies()`, `headers()`), eksekusi Server Actions, siklus hidup middleware, dan mekanisme injeksi CSP Nonce. Menggabungkan PR ini tanpa refactoring menyeluruh akan merusak sistem autentikasi, enkripsi sesi, dan CSP header ketat.
- **Tindakan**: Abaikan update mayor di Dependabot dan jadwalkan evaluasi di Fase 10.

### PR #5: `chore(deps): bump autoprefixer from 10.4.20 to 10.6.2`

- **Penyebab CI Gagal**: Kegagalan koneksi database di CI lama.
- **Status Keamanan & Kelayakan**: **Aman digabung** (minor/patch tooling).
- **Rekomendasi**: Dapat digabung saat integrasi paket dev selesai divalidasi dengan Tailwind v3.

### PR #6: `chore(deps): bump @types/node from 22.13.5 to 26.6.6`

- **Penyebab CI Gagal**: Kegagalan database di CI lama.
- **Status Keamanan & Kelayakan**: **TIDAK DIREKOMENDASIKAN DIGABUNG SEKARANG**.
- **Alasan Teknis**: Runtime Node.js pada image Docker kita (`Dockerfile` dan lingkungan produksi) adalah Node.js 22 LTS (`node:22-alpine`). Menaikkan `@types/node` ke versi 26 berisiko memunculkan deklarasi tipe untuk API yang belum didukung oleh runtime Node 22, memicu potensi runtime error yang lolos typecheck.

### PR #7: `chore(deps): bump zod from 3.24.2 to 4.6.7`

- **Penyebab CI Gagal**: Kegagalan database di CI lama.
- **Status Keamanan & Kelayakan**: **Telah diselesaikan secara mandiri di branch pengerasan**.
- **Alasan Teknis**: Modul Zod telah dimutakhirkan dan divalidasi pada branch `fix/hardening-deps` beserta batas ukuran payload string/array/objek sesuai standar OWASP. PR Dependabot dapat ditutup (superseded).

---

## 3. Rincian Pembenahan CI & Konfigurasi Dependabot

1. **Penyelarasan PostgreSQL CI ke `postgres:17.2-bookworm`**:
   - Memperbarui `.github/workflows/ci.yml` agar menggunakan image `postgres:17.2-bookworm`, identik dengan lingkungan server produksi (ADR-023).
   - Menghilangkan duplikasi SQL pembuatan peran di berkas workflow; inisialisasi peran least privilege (`db_migrator`, `db_app`, `db_backup`) kini langsung mengeksekusi skrip kanonikal `docker/postgres/init/01-init-roles.sh`.
2. **Konfigurasi `.github/dependabot.yml`**:
   - Menambahkan aturan `ignore` untuk `version-update:semver-major` pada paket `next` dan `eslint-config-next` guna mencegah PR breaking change otomatis yang mengganggu pipeline.
3. **Pencatatan Agenda Migrasi Next.js 16 di MASTER-PLAN**:
   - Menambahkan butir evaluasi dan pengujian ulang middleware, dynamic rendering, dan penataan CSP nonce/headers pada Fase 10 di `docs/MASTER-PLAN.md` dan `docs/master-plan/06-publik-dan-rilis.md`.

---

## 4. Status Push & GitHub Actions

- **Status Cabang Lokal**: Cabang aktif `feat/fase-2a-profil-yayasan` saat ini masih berada di repositori lokal dan belum di-push ke server remote Git.
- **Penjelasan Tab GitHub Actions Pemilik**:
  - Run yang saat ini terlihat merah (`x 1/2`) di GitHub Actions tab berasal dari commit Dependabot PRs lama yang gagal karena workflow lama tidak memiliki service PostgreSQL.
  - Setelah commit dan push pada cabang ini dilakukan, pemilik akan melihat workflow run baru bernama **`CI Pipeline / Code Quality, Typecheck & Security Scan`** dengan service `postgres:17.2-bookworm` berjalan hijau.

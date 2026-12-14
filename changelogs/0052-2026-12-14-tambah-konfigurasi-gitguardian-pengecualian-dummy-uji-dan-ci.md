# [ID: 0052] tambah-konfigurasi-gitguardian-pengecualian-dummy-uji-dan-ci

- **Tanggal & Waktu**: 2026-12-14 22.28 WIB (Asia/Jakarta)
- **Tipe Perubahan**: ci | security | config
- **Fase / Modul**: Konfigurasi CI & Pemindaian Rahasia (`.gitguardian.yaml`, `.github/workflows/ci.yml`)
- **Penulis / Agent**: Senior Full-Stack Engineer

---

## 1. Ringkasan Perubahan

Menambahkan konfigurasi `.gitguardian.yaml` untuk mengecualikan berkas uji (`tests/**/*`), dokumentasi, contoh konfigurasi dev, dan template lingkungan dari deteksi _false-positive_, sekaligus mengubah `.github/workflows/ci.yml` agar menghasilkan kata sandi dan kunci sementara (_ephemeral_) secara dinamis menggunakan `openssl rand` saat pipeline berjalan sehingga tidak ada lagi literal sandi di YAML CI.

## 2. Latar Belakang & Alasan

Setiap _push_ ke GitHub memicu notifikasi email _Generic Password_ dari GitGuardian akibat nilai dummy uji di `ci.yml` dan direktori `tests/`.

## 3. Rincian File yang Berubah

- **Ditambah**:
  - `.gitguardian.yaml`
- **Diubah**:
  - `.github/workflows/ci.yml`
  - `vitest.config.ts`
- **Dihapus**: Tidak ada

## 4. Perubahan Basis Data (Database)

- **Nama Migrasi**: `None`
- **Dampak Data**: Tidak ada perubahan skema basis data.

## 5. Perubahan Dependensi (Dependencies)

- **Ditambah**: Tidak ada
- **Diubah / Dihapus**: Tidak ada

## 6. Dampak & Risiko

- Pemindaian kode sumber aplikasi inti (`src/**/*`, `scripts/**/*`) tetap aktif penuh di GitGuardian maupun `pnpm secrets:scan`.
- `vitest.config.ts` kini menghormati `DATABASE_URL`, `ENCRYPTION_KEYS`, dan `BLIND_INDEX_SECRET` dari environment saat dijalankan di CI, tanpa mengubah perilaku pengembangan lokal.

## 7. Prosedur Verifikasi

1. `pnpm check` (`lint`, `typecheck`, `vitest`, `format:check`, `check-layers.mjs`)
2. `pnpm secrets:scan`
3. Verifikasi workflow CI di GitHub Actions setelah push ke `main`.

## 8. Prosedur Rollback

1. `git revert <commit-hash>`.

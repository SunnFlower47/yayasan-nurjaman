# Changelog 0034 — Langkah 0 Pra-Fase 3 (Skrip Gate & E2E Akses Media Produksi)

- **Tanggal**: 2026-12-04
- **Jenis**: Perkakas & Pengujian Keamanan (Langkah 0 Pra-Fase 3)
- **Lingkup**: `scripts/gate.mjs`, `package.json`, dan `tests/e2e/media-access.spec.ts`.

## Ringkasan Perubahan

1. **Skrip `pnpm gate`**:
   - Menambahkan [`scripts/gate.mjs`](file:///scripts/gate.mjs) dan mendaftarkannya pada [`package.json`](file:///package.json) untuk mengeksekusi berurutan `pnpm check`, `pnpm test:e2e`, `pnpm audit --prod`, dan `pnpm secrets:scan`, mencetak satu tabel ringkasan (langkah, hasil, jumlah tes, durasi), serta keluar dengan kode non-nol bila ada tahapan yang gagal.
2. **E2E Akses Media Publik & Privat Otomatis**:
   - Menambahkan [`tests/e2e/media-access.spec.ts`](file:///tests/e2e/media-access.spec.ts) untuk memverifikasi di lingkungan dev maupun stack produksi HTTPS (Caddy + runner non-root read-only) bahwa unggahan logo (`sharp`) melayani `/uploads/...` dengan header `X-Content-Type-Options: nosniff`, aset `PRIVATE` mengembalikan `404` pada `/uploads/...`, dan `/admin/media/[id]` menolak pengguna tanpa `media.view` (`403`) serta melayani pengguna berizin (`200`).

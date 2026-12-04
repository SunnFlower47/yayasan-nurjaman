# Changelog 0039 — Serialisasi Worker Playwright E2E

- **Tanggal**: 2026-12-04
- **Tipe**: Chore / Fix (`feat/fase-3-anggota`)
- **Lingkup**: `playwright.config.ts`.

## Ringkasan Perubahan

- Mengunci `workers: 1` pada `playwright.config.ts` secara seragam baik di CI maupun lokal agar kompilasi rute `next dev -p 3100` tidak bertumpuk dan pengujian yang menyentuh tabel singleton (`foundation_profile`) tidak mengalami race condition antarspec.

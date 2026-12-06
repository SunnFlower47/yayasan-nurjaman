# [ID: 0045] tahap 6 finalisasi panduan ui ux aturan penegakan dan verifikasi gate

- **Tanggal & Waktu**: 2026-12-06 20.54.35 WIB (Asia/Jakarta)
- **Tipe Perubahan**: docs | config | test | ui
- **Fase / Modul**: UI Foundation (Tahap 6: Dokumentasi Standar, Aturan Penegakan ESLint/Vitest, Pengukuran Bundle, dan Gate)
- **Penulis / Agent**: Senior Full-Stack Engineer

---

## 1. Ringkasan Perubahan

Memperbarui `docs/UI-UX-RULES.md` sebagai sumber kebenaran tunggal sistem desain (token `--primary: #187a41`, kontras AA/AAA, aturan layout `AdminShell`, pola halaman `/tambah` terpisah, katalog lengkap `src/components/shared/`), menambahkan aturan penegakan ESLint (`no-restricted-syntax`) serta uji statis Vitest agar kontrol HTML mentah dan `<Link><Button>` bersarang tidak terulang, dan mengukur ukuran bundle produksi sebelum vs sesudah.

## 2. Latar Belakang & Alasan

Menjaga agar seluruh modul berikutnya (Fase 4 hingga Fase 9) konsisten memakai pustaka komponen bersama secara otomatis di lint dan unit test tanpa regresi aksesibilitas maupun HTTP 403 streaming.

## 3. Rincian File yang Berubah

- **Ditambah**:
  - `changelogs/0045-2026-12-06-tahap-6-finalisasi-panduan-ui-ux-aturan-penegakan-dan-verifikasi-gate.md`
- **Diubah**:
  - `docs/UI-UX-RULES.md`
  - `eslint.config.mjs` (penegakan `no-restricted-syntax` untuk `<select>` dan `<input>` selain `file`/`hidden`)
  - `src/modules/members/components/MemberFilterBar.tsx` (mengganti `<input type="search">` dengan `<Input>`)
  - `tests/unit/ui-components.test.ts` (penegakan bebas `<select>`, bebas `<Link><Button>` bersarang, bebas `loading.tsx` di `/admin/*`)

## 4. Perubahan Basis Data (Database)

- **Nama Migrasi**: `None`
- **Dampak Data**: Tidak ada perubahan skema basis data.

## 5. Perubahan Dependensi (Dependencies)

- **Ditambah**: Tidak ada
- **Diubah / Dihapus**: Tidak ada

## 6. Dampak & Risiko

Aturan ESLint dan Vitest berpotensi gagal jika pengembangan fitur berikutnya memakai kontrol HTML mentah ad-hoc; solusi yang diharapkan adalah memakai komponen di `src/components/shared/`.

## 7. Prosedur Verifikasi

1. `pnpm build` (perbandingan ukuran bundle `main` vs `feat/ui-foundation`)
2. `pnpm gate` (lint, typecheck, unit+integrasi, format, check-layers, test:e2e, audit --prod, secrets:scan)

## 8. Prosedur Rollback

1. `git revert <commit-hash>`

## 9. Status Pengujian

- [x] Linting bersih (`pnpm lint`)
- [x] Unit & integrasi bersih (`pnpm vitest run`)
- [x] Build produksi bersih (`pnpm build`)
- [ ] Full `pnpm gate` dijalankan setelah commit final

## 10. Tautan Terkait & Catatan Keamanan

- Keputusan Terkait: `docs/UI-UX-RULES.md`, `docs/ui/DESIGN-DIRECTION.md`, `docs/CODE-STANDARDS.md`.

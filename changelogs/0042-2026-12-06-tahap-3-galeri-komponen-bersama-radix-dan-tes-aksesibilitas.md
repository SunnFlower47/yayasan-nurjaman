# [ID: 0042] Tahap 3 — Sistem Komponen Bersama (Radix UI), Galeri `/dev/ui`, dan Audit Aksesibilitas Axe

- **Tanggal & Waktu**: 2026-12-06 14.29.38 WIB (Asia/Jakarta)
- **Tipe Perubahan**: feat | ui | deps | security
- **Fase / Modul**: Fondasi UI/UX (`feat/ui-foundation`)
- **Penulis / Agent**: Antigravity AI Agent

---

## 1. Ringkasan Perubahan

Memperbarui token desain (`tokens.css` & `globals.css`) sesuai matriks kontras WCAG AA (`--primary: #187a41`, `--muted-foreground: #57534e`, `--info: #0369a1`, dukungan `prefers-reduced-motion` dan CSS `@page` print A4), membangun 26 komponen antarmuka bersama berbasis primitif **Radix UI** di `src/components/shared/`, menyediakan galeri komponen dev-only `/dev/ui` (mengembalikan 404 di produksi), menambahkan pengujian aksesibilitas `@axe-core/playwright` (`0` pelanggaran `serious`/`critical`) beserta unit test `MoneyInput` (`BigInt`), serta menghasilkan halaman review visual `artifacts/ui-review/index.html`.

## 2. Latar Belakang & Alasan

Audit Tahap 1 dan Arah Desain Tahap 2 membutuhkan pustaka komponen tunggal yang aksesibel lewat keyboard & screen reader (Radix focus trap, Esc, panah nav, `aria-sort`), hemat tanpa AI-slop, mendukung dua kepadatan tabel (`Nyaman`/`Padat`) dan `MoneyInput` integer Rupiah berbasis `BigInt` untuk modul keuangan Fase 4 ke atas.

## 3. Rincian File yang Berubah

- **Ditambah**:
  - `src/lib/class-names.ts`
  - `src/components/shared/Breadcrumb.tsx`, `Checkbox.tsx`, `ConfirmDialog.tsx`, `DataTableParts.tsx`, `DatePicker.tsx`, `Dialog.tsx`, `DropdownMenu.tsx`, `EmptyState.tsx`, `FormField.tsx`, `ImageUploader.tsx`, `MoneyInput.tsx`, `Pagination.tsx`, `RadioGroup.tsx`, `Select.tsx`, `Skeleton.tsx`, `StatusBadge.tsx`, `SummaryCard.tsx`, `Switch.tsx`, `Tabs.tsx`, `Textarea.tsx`, `Toast.tsx`, `Tooltip.tsx`, `index.ts`
  - `src/app/dev/ui/page.tsx` dan `src/app/dev/ui/components/{buttons-inputs-section,specialized-inputs-section,overlays-nav-section,datatable-states-section,dev-ui-gallery-client}.tsx`
  - `tests/unit/ui-components.test.ts`
  - `tests/e2e/dev-ui-a11y.spec.ts`
  - `changelogs/0042-2026-12-06-tahap-3-galeri-komponen-bersama-radix-dan-tes-aksesibilitas.md`
- **Diubah**:
  - `package.json`, `pnpm-lock.yaml` (penambahan primitif `@radix-ui/react-*` & devDependency `@axe-core/playwright`)
  - `src/styles/tokens.css`, `src/styles/globals.css`
  - `src/components/shared/{Alert,Button,DataTable,Input,PageHeader}.tsx`
- **Dihapus**:
  - Tidak ada

## 4. Perubahan Basis Data (Database)

- **Nama Migrasi**: `None`
- **Dampak Data**: Tidak ada perubahan skema basis data.

## 5. Perubahan Dependensi (Dependencies)

- **Ditambah**: `@radix-ui/react-checkbox`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-radio-group`, `@radix-ui/react-select`, `@radix-ui/react-switch`, `@radix-ui/react-tabs`, `@radix-ui/react-toast`, `@radix-ui/react-tooltip`, dan `@axe-core/playwright` (devDependency). `pnpm audit --prod`: 0 kerentanan.

## 6. Dampak & Risiko

Seluruh layar existing tetap kompatibel karena prop lama komponen bersama tetap dipertahankan sebelum migrasi per layar pada Tahap 4. Halaman `/dev/ui` mengembalikan HTTP 404 di lingkungan produksi dan sudah ditandai `noindex, nofollow, noarchive`.

## 7. Prosedur Verifikasi

1. `pnpm check` (`lint`, `typecheck`, `vitest`, `format:check`, `check-layers`)
2. `pnpm test:e2e tests/e2e/dev-ui-a11y.spec.ts`
3. Buka `artifacts/ui-review/index.html` untuk meninjau galeri `/dev/ui` berdampingan dengan layar baseline.

## 8. Prosedur Rollback

1. `git revert <commit-hash>` dan jalankan `pnpm install`.

## 9. Status Pengujian

- [x] `pnpm lint`, `pnpm typecheck`, `check-layers.mjs` bersih
- [x] Uji unit komponen (`tests/unit/ui-components.test.ts`) lulus
- [x] Audit `@axe-core/playwright` pada `/dev/ui` lulus dengan 0 pelanggaran `serious`/`critical`

## 10. Tautan Terkait & Catatan Keamanan

- Dokumen Terkait: `docs/ui/AUDIT.md`, `docs/ui/DESIGN-DIRECTION.md`, `docs/SECURITY.md`
- Catatan Keamanan: Pengujian Playwright memverifikasi 0 pelanggaran CSP dan 0 permintaan jaringan eksternal dari `/dev/ui`.

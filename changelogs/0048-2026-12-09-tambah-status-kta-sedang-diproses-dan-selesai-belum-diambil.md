# [ID: 0048] tambah-status-kta-sedang-diproses-dan-selesai-belum-diambil

- **Tanggal & Waktu**: 2026-12-09 23.37.31 WIB (Asia/Jakarta)
- **Tipe Perubahan**: db | feat | ui | docs
- **Fase / Modul**: Modul Anggota & KTA (Fase 3 / Ekspansi Siklus Status KTA)
- **Penulis / Agent**: Senior Full-Stack Engineer

---

## 1. Ringkasan Perubahan

Menambahkan dua status baru pada enum PostgreSQL `kta_status` (`IN_PROCESS` — _Sedang Diproses / Dibuat_, dan `READY_PICKUP` — _Selesai (Belum Diambil)_) melengkapi `NOT_ISSUED` (_Belum Dibuat_) dan `ISSUED` (_Sudah Terbit_), memperbarui dokumen basis data (`03-anggota.md`, `15-diff-vs-draf.md`), skema validasi, layanan KTA, filter daftar anggota & Pusat Ekspor, serta tombol aksi cepat pada detail anggota.

## 2. Latar Belakang & Alasan

Pengurus membutuhkan pelacakan status pembuatan fisik KTA secara bertahap mulai dari belum dibuat, sedang diproses cetak, sudah selesai dicetak namun belum diambil anggota, hingga sudah terbit/diserahkan.

## 3. Rincian File yang Berubah

- **Ditambah**:
  - `prisma/migrations/20261209000000_add_kta_lifecycle_statuses/migration.sql`
  - `src/modules/members/lib/kta-status.ts`
- **Diubah**:
  - `docs/database/03-anggota.md`, `docs/database/15-diff-vs-draf.md`
  - `prisma/schema/03-members.prisma`
  - `src/modules/members/types/index.ts`, `lib/member-helpers.ts`, `schemas/{kta-schemas.ts,member-schemas.ts,import-export-schemas.ts}`, `repositories/member-kta.repository.ts`, `services/member-kta.service.ts`
  - `src/modules/members/components/{KtaSections.tsx,MemberKtaCard.tsx,MemberFilterBar.tsx,member-table-columns.tsx,PrintMembersView.tsx}`
  - `src/modules/export-center/components/MembersExportTab.tsx`
  - `tests/unit/members.test.ts`, `tests/integration/members.test.ts`, `tests/e2e/members-kta-settings.spec.ts`
- **Dihapus**: Tidak ada

## 4. Perubahan Basis Data (Database)

- **Nama Migrasi**: `20261209000000_add_kta_lifecycle_statuses`
- **Dampak Data**: Ekspansi enum aman (`ALTER TYPE "kta_status" ADD VALUE IF NOT EXISTS ...`), tidak ada perubahan/kehilangan data baris eksisting. Saat status berpindah ke `READY_PICKUP`, nomor KTA otomatis dialokasikan sekali (bila kosong) dan dipertahankan saat berpindah ke `ISSUED`.

## 5. Perubahan Dependensi (Dependencies)

- **Ditambah**: Tidak ada
- **Diubah / Dihapus**: Tidak ada

## 6. Dampak & Risiko

- Migrasi bersifat _additive expand-only_ sehingga aman dijalankan tanpa downtime.
- Aturan integritas `CHECK (kta_status <> 'ISSUED' OR kta_issued_on IS NOT NULL)` tetap berlaku.

## 7. Prosedur Verifikasi

1. `pnpm check` (`eslint`, `tsc`, `vitest`, `prettier --check`, `check-layers.mjs`)
2. `pnpm test:e2e`
3. `pnpm gate`

## 8. Prosedur Rollback

1. Kembalikan kode aplikasi melalui `git revert <commit-hash>` (nilai enum tambahan di PostgreSQL tidak mengganggu kode lama karena bersifat backward-compatible).

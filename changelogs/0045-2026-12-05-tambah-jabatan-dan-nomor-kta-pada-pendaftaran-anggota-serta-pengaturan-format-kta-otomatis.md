# [ID: 0045] Tambah Jabatan dan Nomor KTA pada Pendaftaran Anggota serta Pengaturan Format KTA Otomatis

- **Tanggal & Waktu**: 2026-12-05 22.04.57 WIB (Asia/Jakarta)
- **Tipe Perubahan**: feat, db, docs, ui
- **Fase / Modul**: Modul Anggota & Pengaturan Sistem (`/admin/anggota`, `/admin/pengaturan`)
- **Penulis / Agent**: Antigravity AI Agent

---

## 1. Ringkasan Perubahan

Menambahkan pilihan **Jabatan Awal** (`positionId` dan `decreeRef` opsional) serta input **Nomor KTA (Opsional)** pada dialog Tambah Anggota, beserta modul & halaman baru **Pengaturan Sistem** (`/admin/pengaturan`) untuk mengatur templat penomoran KTA otomatis (`kta_number_format` di `app_settings`). Bila nomor KTA diisi saat pendaftaran anggota, KTA langsung berstatus `ISSUED` pada tanggal bergabung; bila dikosongkan, KTA tetap `NOT_ISSUED` dan akan mendapat nomor otomatis tanpa celah (`SequenceScope.KTA` dengan row-lock `SELECT ... FOR UPDATE`) sesuai format Pengaturan saat KTA diterbitkan.

## 2. Latar Belakang & Alasan

Permintaan pemilik untuk mempercepat pendaftaran anggota baru agar jabatan awal dan nomor KTA dapat langsung dicatat dalam satu formulir, sekaligus menyediakan pengaturan terpusat bagi format nomor KTA otomatis ketika nomor KTA dikosongkan saat penerbitan.

## 3. Rincian File yang Berubah

- **Ditambah**:
  - `prisma/migrations/20261206000000_kta_sequence_scope/migration.sql`
  - `prisma/schema/migrations/20261206000000_kta_sequence_scope/migration.sql`
  - `src/modules/settings/schemas/kta-format.schema.ts`
  - `src/modules/settings/repositories/settings.repository.ts`
  - `src/modules/settings/services/settings.service.ts`
  - `src/modules/settings/actions/settings.action.ts`
  - `src/modules/settings/components/SystemSettingsView.tsx`
  - `src/modules/settings/index.ts`
  - `src/app/(admin)/admin/pengaturan/page.tsx`
  - `src/modules/members/components/CreateMemberExtras.tsx`
  - `tests/unit/settings-kta.test.ts`
  - `tests/e2e/members-kta-settings.spec.ts`
- **Diubah**:
  - `docs/database/02-pengaturan-profil-media.md`
  - `docs/database/15-diff-vs-draf.md`
  - `prisma/schema/02-profile-media.prisma`
  - `prisma/seeds/members-seed.ts`
  - `prisma/seed.ts`
  - `src/components/layout/AdminSidebar.tsx`
  - `src/modules/finance/repositories/ledger-sequence.ts`
  - `src/modules/members/schemas/member-schemas.ts`
  - `src/modules/members/repositories/member-sequence.ts`
  - `src/modules/members/repositories/member-write.repository.ts`
  - `src/modules/members/repositories/member-kta.repository.ts`
  - `src/modules/members/services/member.service.ts`
  - `src/modules/members/services/member-kta.service.ts`
  - `src/modules/members/actions/member-mutations.action.ts`
  - `src/modules/members/actions/member-kta.action.ts`
  - `src/modules/members/components/CreateMemberDialog.tsx`
  - `src/modules/members/components/MemberTableView.tsx`
  - `src/modules/members/components/MemberKtaCard.tsx`
  - `src/modules/members/components/KtaSections.tsx`
  - `tests/integration/members.test.ts`
- **Dihapus**:
  - Tidak ada

## 4. Perubahan Basis Data (Database)

- **Nama Migrasi**: `20261206000000_kta_sequence_scope`
- **Dampak Data**: Menambahkan nilai enum `KTA` pada `sequence_scope` (`ALTER TYPE "sequence_scope" ADD VALUE IF NOT EXISTS 'KTA'`) serta seed idempoten kunci `"kta_number_format"` pada `app_settings` (`{ template: "{PREFIX}{YYYY}-{SEQ}", prefix: "KTA-", padLength: 5, resetYearly: true }`).

## 5. Perubahan Dependensi (Dependencies)

- **Ditambah**: Tidak ada
- **Diubah / Dihapus**: Tidak ada

## 6. Dampak & Risiko

- Penomoran KTA otomatis menggunakan penguncian baris `SELECT ... FOR UPDATE` pada `number_sequences` untuk menjamin urutan bebas duplikasi, dan memeriksa nomor KTA manual yang sudah terpakai agar tidak bertabrakan pada indeks unik `members_kta_no_unique_idx`.
- Seluruh aksi mutasi pengaturan dan keanggotaan dilindungi validasi origin (`verifyActionOrigin`), validasi Zod, izin server (`settings.view`, `settings.manage`, `members.create`, `kta.manage`), serta dicatat di `audit_logs`.

## 7. Prosedur Verifikasi

1. `pnpm prisma migrate deploy` dan `pnpm db:seed`
2. `pnpm gate` (mencakup `lint`, `typecheck`, `vitest`, `format:check`, `check-layers`, `playwright test`, `audit --prod`, `secrets:scan`)

## 8. Prosedur Rollback

1. `git revert <commit-hash>`
2. Catatan PostgreSQL: nilai enum `KTA` pada `sequence_scope` bersifat aditif dan aman dipertahankan bila tidak dipakai.

## 9. Status Pengujian

- [x] Linting, typecheck, format, layer boundary bersih (`pnpm check`)
- [x] Uji unit & integrasi lulus (`pnpm test`)
- [x] Uji E2E Playwright, audit dependensi prod, dan secrets scan lulus (`pnpm gate`)

## 10. Tautan Terkait & Catatan Keamanan

- Keputusan Terkait: `docs/database/02-pengaturan-profil-media.md`, `docs/SECURITY.md`, `docs/CODE-STANDARDS.md`
- Catatan Keamanan: Akses halaman `/admin/pengaturan` dibatasi izin `settings.view`, perubahan format wajib `settings.manage`, dan input templat KTA dibatasi karakter serta token aman yang divalidasi Zod di server.

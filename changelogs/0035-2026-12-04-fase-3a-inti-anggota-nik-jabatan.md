# Changelog 0035 — Sub-fase 3a (Inti Keanggotaan, Enkripsi NIK & Master Jabatan)

- **Tanggal**: 2026-12-04
- **Jenis**: Fitur & Keamanan (Fase 3a)
- **Lingkup**: Dokumentasi DB, Skema & Migrasi Prisma (`number_sequences`, `member_positions`, `members`, `member_position_history`, FK `users.member_id`), Kriptografi NIK & `BLIND_INDEX_SECRET`, Izin Granular, Modul Domain `members`, Tautan Anggota di `/admin/pengguna/[id]`, dan UI `/admin/anggota` & `/admin/jabatan`.

## Ringkasan Perubahan

1. **Basis Data & Migrasi Ekspansi**:
   - Memperbarui [`docs/database/03-anggota.md`](file:///docs/database/03-anggota.md) dan [`docs/database/15-diff-vs-draf.md`](file:///docs/database/15-diff-vs-draf.md) terlebih dahulu.
   - Menambahkan model `NumberSequence`, `MemberPosition`, `Member`, `MemberPositionHistory`, serta FK unik `users.member_id → members(id)` (`ON DELETE RESTRICT`) pada [`prisma/migrations/20261204000000_fase_3a_members_core/migration.sql`](file:///prisma/migrations/20261204000000_fase_3a_members_core/migration.sql).
   - Menegakkan `btree_gist` `EXCLUDE USING gist` agar periode jabatan tidak tumpang tindih, indeks unik parsial `WHERE deleted_at IS NULL`, constraint `left_on >= joined_on`, `kta_issued_on` wajib saat `ISSUED`, serta pencabutan hak `DELETE` pada `members` untuk `db_app`.

2. **Enkripsi NIK & Pencarian Blind Index**:
   - Memvalidasi `BLIND_INDEX_SECRET` (minimal 32 karakter, fail-fast) di [`src/lib/env.ts`](file:///src/lib/env.ts) dan mendokumentasikannya di [`.env.example`](file:///d:/PROJECT/yayasan-nurjaman/.env.example).
   - Menambahkan helper `normalizeNik`, `computeNikBlindIndex`, `encryptNik`, `decryptNik`, dan `maskNik` (menampilkan 4 digit terakhir) pada [`src/lib/crypto/blind-index.ts`](file:///src/lib/crypto/blind-index.ts) dengan AAD `members:nik_enc:<id>`.

3. **Izin, Modul Domain `src/modules/members/`, & Tautan Akun**:
   - Menambahkan 9 izin anggota/jabatan/KTA di [`src/modules/auth/permissions.ts`](file:///src/modules/auth/permissions.ts) dan seed awal 7 jabatan + sekuens `ANG-` di [`prisma/seeds/members-seed.ts`](file:///prisma/seeds/members-seed.ts).
   - Membangun modul `members` dengan alokasi `member_no` gapless via `SELECT ... FOR UPDATE`, pencarian NIK persis via POST action tanpa membocorkan NIK di URL/log/audit, penayangan NIK penuh (`members.view_nik` + re-autentikasi 5 menit + audit), riwayat jabatan, soft delete konfirmasi nama, dan tautan 1:1 anggota ↔ akun pada `/admin/pengguna/[id]`.

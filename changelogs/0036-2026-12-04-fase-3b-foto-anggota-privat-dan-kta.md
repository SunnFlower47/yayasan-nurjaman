# Changelog 0036 — Sub-fase 3b: Foto Anggota Privat & Manajemen KTA

- **Tanggal**: 2026-12-04
- **Tipe**: Feature (`feat/fase-3-anggota`)
- **Lingkup**: Foto anggota `PRIVATE`, pindaian & status KTA, dan catatan job pembersihan media yatim Fase 8.

## Ringkasan Perubahan

1. **Penyimpanan Media Privat Anggota (`PHOTO` & `KTA_SCAN`)**:
   - Menambahkan `src/modules/members/schemas/kta-schemas.ts`, `member-kta.repository.ts`, `member-kta.service.ts`, dan `member-kta.action.ts`.
   - Seluruh unggahan foto anggota dan pindaian KTA dipaksa `visibility = "PRIVATE"` di sisi server dan melalui verifikasi izin ganda (`members.update` + `media.upload` atau `kta.manage` + `media.upload`), pembatasan laju unggahan, magic bytes, dan re-encode Sharp.
   - Penggantian atau pelepasan foto/pindaian KTA hanya melakukan _soft delete_ pada `media_assets` tanpa menghapus berkas fisik disk langsung.
2. **Pencatatan KTA & Ringkasan**:
   - Menambahkan fitur pembaruan `kta_status`, `kta_no` (unik parsial saat terisi), dan `kta_issued_on`, beserta tombol cepat `"Tandai KTA Sudah Dibuat"` pada detail anggota (`/admin/anggota/[id]`).
   - Menambahkan ringkasan `"Belum Punya KTA: X"` pada halaman `/admin/anggota` dengan filter satu klik ke `ktaStatus=NOT_ISSUED`.
3. **Dokumentasi & Pengujian**:
   - Memperbarui `docs/MASTER-PLAN.md` dan `docs/master-plan/05-pelaporan-dan-cms.md` Fase 8 untuk menambahkan tugas job latar belakang pembersihan berkas fisik media yatim/_soft-deleted_.
   - Menambah uji unit `updateMemberKtaSchema` di `tests/unit/members.test.ts` dan uji integrasi foto privat, soft-delete media lama tanpa hapus fisik, serta penghitung KTA di `tests/integration/members.test.ts`.

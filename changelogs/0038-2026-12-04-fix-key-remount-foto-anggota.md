# Changelog 0038 — Perbaikan Key Remount Kartu Foto Anggota

- **Tanggal**: 2026-12-04
- **Tipe**: Fix (`feat/fase-3-anggota`)
- **Lingkup**: `MemberDetailView.tsx` & `tests/e2e/members-fase3.spec.ts`.

## Ringkasan Perubahan

1. Menghapus `key="photo-${id}-${version}"` pada `MemberPhotoCard` agar pembaruan versi anggota tidak me-remount kartu foto secara tiba-tiba dan menghapus pesan umpan balik unggahan di lingkungan produksi yang berlatensi rendah.
2. Memperkuat asersi E2E foto anggota privat di `tests/e2e/members-fase3.spec.ts` untuk memverifikasi status terpersis (`Tersimpan (PRIVATE)`) dan visibilitas `img[alt="Foto anggota privat"]`.

# [ID: 0041] Tahap 2 — Arah Desain UI/UX dan Matriks Kontras WCAG AA

- **Tanggal & Waktu**: 2026-12-06 14.19.48 WIB (Asia/Jakarta)
- **Tipe Perubahan**: docs
- **Fase / Modul**: Fondasi UI/UX (`feat/ui-foundation`)
- **Penulis / Agent**: Antigravity AI Agent

---

## 1. Ringkasan Perubahan

Menetapkan `docs/ui/DESIGN-DIRECTION.md` (76 baris) sebagai dokumen arah desain resmi untuk sistem komponen bersama dan perombakan antarmuka, lengkap dengan tabel rasio kontras terhitung secara matematis sesuai WCAG AA, aturan tipografi dua keluarga font self-hosted, skala spacing 4/8px, radius terkendali, tata letak shell responsif, mode kepadatan tabel ganda, serta pedoman bahasa Indonesia baku.

## 2. Latar Belakang & Alasan

Audit Tahap 1 menemukan pelanggaran kontras pada varian hijau terang (`#1b9b4f` rasio 3.59:1 untuk teks kecil), ketidakkonsistenan radius & bayangan, serta absennya standar kepadatan tabel maupun tata letak mobile. Dokumen ini mengunci standar sebelum membangun galeri komponen pada Tahap 3.

## 3. Rincian File yang Berubah

- **Ditambah**:
  - `docs/ui/DESIGN-DIRECTION.md`
  - `changelogs/0041-2026-12-06-tahap-2-arah-desain-ui-ux-sistem-komponen.md`
- **Diubah**:
  - Tidak ada
- **Dihapus**:
  - Tidak ada

## 4. Perubahan Basis Data (Database)

- **Nama Migrasi**: `None`
- **Dampak Data**: Tidak ada perubahan skema basis data.

## 5. Perubahan Dependensi (Dependencies)

- **Ditambah**: Tidak ada
- **Diubah / Dihapus**: Tidak ada

## 6. Dampak & Risiko

Dokumen spesifikasi desain murni; tidak mengubah kode runtime aplikasi hingga Tahap 3 dan 4 dijalankan.

## 7. Prosedur Verifikasi

1. Memeriksa batas maksimal 200 baris pada `docs/ui/DESIGN-DIRECTION.md` (terverifikasi 76 baris).
2. Memverifikasi rasio kontras WCAG AA via skrip Node.js.

## 8. Prosedur Rollback

1. `git revert <commit-hash>`

## 9. Status Pengujian

- [x] Pre-commit hook (`secrets:scan`, `prettier`, `check-layers`)

## 10. Tautan Terkait & Catatan Keamanan

- Dokumen Terkait: `docs/ui/AUDIT.md`, `docs/ui/DESIGN-DIRECTION.md`, `docs/UI-UX-RULES.md`, `docs/SECURITY.md`
- Catatan Keamanan: Font hanya diizinkan self-hosted lewat `next/font` tanpa CDN eksternal baru sesuai kebijakan CSP.

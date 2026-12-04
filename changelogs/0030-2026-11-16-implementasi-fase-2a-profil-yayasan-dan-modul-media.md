# Changelog 0030: Implementasi Fase 2a — Profil Yayasan, Modul Media, dan Tata Kelola Kelembagaan

- **Tanggal**: 2026-11-16
- **Tipe**: Feature / Database / Security / UI
- **Penulis**: AI Pair Programmer
- **Fase**: Fase 2a — Pengaturan Profil Yayasan & Unggah Media

---

## 1. Konteks & Lingkup Perubahan

Fase 2a berfokus pada penyediaan fondasi data dan panel administratif untuk mengelola profil resmi yayasan, data legalitas hukum pendirian, alamat kontak sekretariat, perumusan visi dan butir misi, tautan akun media sosial resmi, serta penanganan berkas aset media (logo, favicon, dan banner beranda).

Sesuai aturan Master Plan, implementasi Fase 2a diselesaikan secara ketat tanpa menyentuh manajemen pengguna (yang merupakan ruang lingkup Fase 2b).

---

## 2. Rincian Perubahan Teknis

### A. Skema Basis Data & Hak Akses Minimal (ADR-004 & docs/database/02-pengaturan-profil-media.md)

1. **Enum & Model Prisma Baru**:
   - `StorageBackend`: `LOCAL`, `S3`.
   - `MediaVisibility`: `PUBLIC`, `PRIVATE`.
   - `MediaAsset`: Penyimpanan metadata berkas biner gambar (kunci acak UUID, ukuran BigInt, hash SHA-256, resolusi lebar/tinggi, alt text, dan status soft-delete).
   - `FoundationProfile`: Tabel tunggal (_singleton pattern_) dengan _database constraint_ `CHECK (id = 1)` dan kendali konkurensi optimistik via kolom `version`.
   - `FoundationMission`: Butir-butir misi bernomor urut dan status aktif/nonaktif.
   - `FoundationSocialLink`: Tautan akun media sosial resmi per platform.
2. **Migrasi Basis Data**:
   - Berkas migrasi `prisma/migrations/20261116000000_foundation_profile_and_media/migration.sql`.
   - Menetapkan kepemilikan skema ke `db_migrator` dan memberikan izin DML minimal (`SELECT, INSERT, UPDATE, DELETE`) kepada peran `db_app`.
3. **Database Seeding Idempoten**:
   - Helper `prisma/seeds/profile-seed.ts` menjamin baris tunggal profil yayasan (`id: 1`, nama: "Yayasan Nurjaman Bongas Purwakarta", placeholder `[Belum Diisi]`), 4 butir misi dasar, dan 3 platform media sosial bawaan. Seeding aman dijalankan berulang tanpa menduplikasi data.

### B. Modul Media & Keamanan Berkas (ADR-013 & docs/SECURITY.md)

1. **Abstraksi StorageProvider**:
   - Interface `StorageProvider` (`putObject`, `getObject`, `deleteObject`, `exists`, `getPublicUrl`).
   - Implementasi `LocalStorageProvider` yang mengarahkan berkas ke volume aman (`/var/data/uploads_public` dan `/var/data/uploads_private` pada produksi Docker, atau `./uploads/*` pada lokal).
   - Dilengkapi validasi pencegahan _Path Traversal_ (`path.resolve` boundary check).
2. **Validasi & Sanitasi Gambar Ketat**:
   - Validasi format berbasis _magic bytes_ biner (`PNG`, `JPEG`, `WebP`).
   - Penolakan mutlak berkas `SVG` untuk mencegah eksploitasi Stored XSS / XML External Entity (XXE).
   - Batas ukuran berkas maksimal 5 MB (`MAX_FILE_SIZE_BYTES`).
   - Re-encoding gambar menggunakan `sharp` v0.35 untuk standardisasi WebP/PNG/JPEG, mengeliminasi seluruh metadata sensitif (termasuk EXIF geolokasi kamera).
   - Penyimpanan berkas menggunakan nama acak UUID (`crypto.randomUUID()`) dan penghitungan sidik jari kriptografis SHA-256.
3. **Penyajian Media**:
   - Jalur publik: Route handler dev `/uploads/[...path]` yang hanya melayani visibilitas `PUBLIC` dengan header proteksi `X-Content-Type-Options: nosniff`.
   - Jalur privat: Route handler `/admin/media/[id]` dengan penegakan izin server `requirePermission("media.view")`.

### C. Modul Profil Yayasan & Otorisasi RBAC

1. **Katalog Izin Baru**:
   - Menambahkan 5 izin granular: `profile.view`, `profile.update`, `media.upload`, `media.view`, `media.delete`.
   - Menetapkan seluruh izin baru kepada peran `SUPER_ADMIN`.
2. **Optimistic Concurrency Control**:
   - Mencegah _lost-update anomaly_ pada pengeditan profil bersamaan melalui verifikasi klausa `where: { id: 1, version: expectedVersion }` dan kenaikan `version: { increment: 1 }`.
   - Mengubah kode Prisma `P2025` menjadi `OptimisticConcurrencyError` ramah pengguna.
3. **Jejak Audit Append-Only**:
   - Setiap mutasi profil, misi, tautan sosial, dan unggahan media dicatat ke `audit_logs` dengan `actorUserId`, IP client, User-Agent, dan Request-ID.

### D. Antarmuka Panel Admin (`/admin/profil-yayasan`)

1. Halaman admin modular mematuhi batas ukuran bersih (seluruh file $\le 250$ baris, komponen $\le 150$ baris, kompleksitas per fungsi $\le 10$).
2. Sub-komponen tab: Identitas, Aset Logo & Media, Legalitas & Notaris, Kontak & Alamat Sekretariat, Butir Misi Lembaga, dan Media Sosial.
3. Integrasi dinamis profil yayasan ke layout: nama dan logo yayasan dari basis data kini otomatis tercermin pada sidebar pengurus (`AdminSidebar`), header, kartu ringkasan dashboard, dan halaman masuk publik (`/masuk`).

---

## 3. Hasil Pengujian & Verifikasi Kualitas

- **Uji Unit & Integrasi (Vitest)**: 12 test files, 76 tes lulus 100% (termasuk validasi magic bytes, isolasi singleton basis data, dan optimistic locking).
- **Uji E2E Playwright**: 17 tes lulus 100% (termasuk tes alur profil yayasan pada port uji terisolasi 3100 dan database `yayasan_e2e_db`).
- **Pemeriksaan Lapis Arsitektur (`check-layers.mjs`)**: 0 pelanggaran.
- **Pemeriksaan ESLint**: 0 error, 0 warning.
- **Pemeriksaan Tipe TypeScript (`tsc --noEmit`)**: 0 error.
- **Pemeriksaan Format Prettier**: Bersih 100%.
- **Pemindaian Rahasia (`scan-secrets.mjs`)**: 0 rahasia terdeteksi pada 191 berkas.
- **Audit Dependensi Produksi (`pnpm audit --prod`)**: 0 kerentanan.

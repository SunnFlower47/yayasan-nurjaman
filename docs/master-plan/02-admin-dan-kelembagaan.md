# Rincian Fase 1 & 2: Fondasi Admin, Kelembagaan & Manajemen Pengguna

Dokumen ini memuat spesifikasi teknis lengkap, ruang lingkup, checklist keamanan, dan pengujian kasus negatif untuk kelompok fase administrasi kelembagaan. Dokumen induk: [`docs/MASTER-PLAN.md`](file:///docs/MASTER-PLAN.md).

---

### Fase 1: Fondasi Admin: Autentikasi, 2FA, Sesi, RBAC, Layout Admin & Audit Log

- **Tujuan**: Menyiapkan akses masuk aman, hierarki izin pengguna, shell layout admin, dan audit log inti.
- **Ruang Lingkup**:
  - [ ] Pemetaan dan implementasi auth tipis buatan sendiri di awal Fase 1 (Argon2id, token hash 256-bit, rotasi sesi login/hak akses, TOTP replay prevention, DB rate limit IPv6 /64, modul tunggal `src/modules/auth` sesuai ADR-011).
  - Skema tabel User, Session, Role, Permission, dan AuditLog di Prisma (sesuai draf pemilik 12 tabel Modul 1).
  - Autentikasi berbasis username + password ter-hash Argon2id, cookie sesi aman (`HttpOnly`, `SameSite=Lax`, `Secure`, prefix `__Host-`).
  - Otentikasi dua faktor (TOTP RFC 6238) wajib untuk Super Admin, Ketua, dan Bendahara.
  - Sistem verifikasi izin server-side (`requireUser()`, `requirePermission()`) pada setiap Server Action.
  - Shell layout admin (Sidebar responsif, Header pengurus, Breadcrumb, Dark mode).
  - Pustaka komponen atomik bersama di `src/components/ui/` dan `src/components/shared/` dasar.
  - Service Audit Log append-only terpusat.
- **Checklist Keamanan**:
  - [ ] Rate limiting login (maks 5 kegagalan per 15 menit per IP).
  - [ ] Session invalidation instan saat logout dan saat pergantian password.
  - [ ] Otorisasi server-side aktif pada seluruh Server Action admin (bukan hanya middleware).
- **Checklist Pengujian Kasus Negatif**:
  - [ ] Permintaan Server Action tanpa sesi ditolak (HTTP 401 Unauthorized).
  - [ ] Pengguna tanpa hak akses ditolak saat memanggil aksi administratif (HTTP 403 Forbidden).
  - [ ] Login dengan 6 kali password salah diblokir sementara (HTTP 429 Too Many Requests).

---

### Fase 2: Pengaturan Sistem, Profil Yayasan (Sisi Admin) & Manajemen Pengguna

- **Status**:
  - **Fase 2a (Profil Yayasan & Unggah Media)**: **Selesai** `[ID: 0030]`
  - **Fase 2b (Manajemen Pengguna & Penugasan Peran)**: **Selesai** `[ID: 0033]`
- **Tujuan**: Memfasilitasi konfigurasi identitas kelembagaan dinamis dan manajemen hak akses pengguna oleh Super Admin.
- **Ruang Lingkup Fase 2a (Selesai)**:
  - [x] Skema tabel `media_assets`, `foundation_profile` (singleton CHECK id=1), `foundation_missions`, `foundation_social_links`.
  - [x] Modul `src/modules/media` dengan abstraksi `StorageProvider` (ADR-013), `LocalStorageProvider`, magic bytes sniffing (PNG, JPEG, WebP; tolak SVG), batas 5 MB, dan re-encode `sharp` (strip EXIF metadata).
  - [x] Modul `src/modules/foundation-profile` dengan kendali konkurensi optimistik (`version`), sinkronisasi transaksional misi & tautan sosial, serta jejak audit terpusat.
  - [x] Antarmuka admin `/admin/profil-yayasan` (Identitas, Legalitas, Kontak, Misi, Medsos, Logo/Favicon/Hero) mematuhi batas ukuran bersih.
  - [x] Integrasi profil dinamis ke layout admin (sidebar, header) dan halaman masuk (`/masuk`).
- **Ruang Lingkup Fase 2b (Selesai)**:
  - [x] Izin granular pengguna & peran (`users.view`, `users.create`, `users.update`, `users.disable`, `users.reset_password`, `users.reset_2fa`, `users.revoke_sessions`, `users.manage_super_admin`, `roles.view`, `roles.update`).
  - [x] Kolom `users.version` untuk optimistic locking serta penguncian baris transaksional (`FOR UPDATE`) guna mencegah sistem kehilangan `SUPER_ADMIN` aktif terakhir.
  - [x] Halaman `/admin/pengguna`, `/admin/pengguna/[id]`, dan `/admin/peran` beserta step-up re-autentikasi 5 menit (sandi + TOTP), sandi sementara sekali lihat, penegakan HTTP 403 di `/admin/audit`, serta dokumentasi lupa sandi di `RUNBOOK.md`.
- **Checklist Keamanan**:
  - [x] Hanya Super Admin (`users.manage_super_admin` & `roles.update`) yang berhak memodifikasi matriks izin peran serta menetapkan/mencabut peran `SUPER_ADMIN`.
  - [x] Otentikasi ulang (_step-up auth_ 5 menit: sandi + TOTP) wajib pada aksi sensitif (buat akun, ubah peran, nonaktifkan, reset sandi, reset 2FA, dan ubah izin peran).
- **Checklist Pengujian Kasus Negatif**:
  - [x] Staf biasa tanpa izin ditolak pada Server Action (`PERMISSION_DENIED`) maupun rute admin (HTTP 403).
  - [x] Pembaruan profil dengan data malformasi (email/URL tidak valid) ditolak skema Zod (422).

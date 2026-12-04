/**
 * Katalog Izin Resmi Sistem (Code-Sourced Permission Catalog)
 * Yayasan Nurjaman Bongas Purwakarta (Fase 1–2)
 *
 * Format kode izin: <modul>.<aksi>
 * Seluruh otorisasi server-side mengevaluasi katalog izin ini.
 */

export interface SystemPermissionDef {
  code: string;
  module: string;
  action: string;
  description: string;
}

export const SYSTEM_PERMISSIONS: readonly SystemPermissionDef[] = [
  // Modul Autentikasi & Sesi
  {
    code: "auth.login",
    module: "auth",
    action: "login",
    description: "Masuk ke panel administrasi internal yayasan",
  },
  {
    code: "auth.step_up",
    module: "auth",
    action: "step_up",
    description: "Melakukan re-autentikasi untuk aksi berisiko tinggi",
  },

  // Modul Manajemen Pengguna (Users)
  {
    code: "users.view",
    module: "users",
    action: "view",
    description: "Melihat daftar, detail, dan sesi aktif pengguna sistem",
  },
  {
    code: "users.create",
    module: "users",
    action: "create",
    description: "Menambah akun pengguna baru beserta sandi sementara",
  },
  {
    code: "users.update",
    module: "users",
    action: "update",
    description: "Mengubah nama, email, dan penugasan peran non-Super-Admin",
  },
  {
    code: "users.disable",
    module: "users",
    action: "disable",
    description: "Menonaktifkan dan mengaktifkan kembali akun pengguna",
  },
  {
    code: "users.reset_password",
    module: "users",
    action: "reset_password",
    description: "Mereset kata sandi pengguna dengan sandi sementara sekali lihat",
  },
  {
    code: "users.reset_2fa",
    module: "users",
    action: "reset_2fa",
    description: "Mereset kredensial 2FA TOTP dan kode pemulihan pengguna",
  },
  {
    code: "users.revoke_sessions",
    module: "users",
    action: "revoke_sessions",
    description: "Mencabut sesi login aktif milik pengguna lain",
  },
  {
    code: "users.manage_super_admin",
    module: "users",
    action: "manage_super_admin",
    description: "Memberikan atau mencabut peran SUPER_ADMIN pada pengguna",
  },

  // Modul Peran & Izin (Roles)
  {
    code: "roles.view",
    module: "roles",
    action: "view",
    description: "Melihat daftar peran dan matriks izin sistem",
  },
  {
    code: "roles.update",
    module: "roles",
    action: "update",
    description: "Mengubah matriks izin peran non-Super-Admin",
  },

  // Modul Pengaturan & Profil Kelembagaan (Settings)
  {
    code: "settings.view",
    module: "settings",
    action: "view",
    description: "Melihat profil kelembagaan yayasan dan pengaturan sistem",
  },
  {
    code: "settings.manage",
    module: "settings",
    action: "manage",
    description: "Memperbarui data legalitas, profil, dan konfigurasi yayasan",
  },

  // Modul Profil Kelembagaan (Profile)
  {
    code: "profile.view",
    module: "profile",
    action: "view",
    description: "Melihat data identitas, legalitas, visi, dan misi yayasan",
  },
  {
    code: "profile.update",
    module: "profile",
    action: "update",
    description: "Memperbarui data identitas, legalitas, visi, dan misi yayasan",
  },

  // Modul Media & Aset Berkas (Media)
  {
    code: "media.upload",
    module: "media",
    action: "upload",
    description: "Mengunggah berkas aset gambar dan dokumen yayasan",
  },
  {
    code: "media.view",
    module: "media",
    action: "view",
    description: "Melihat dan mengunduh berkas aset media yayasan",
  },
  {
    code: "media.delete",
    module: "media",
    action: "delete",
    description: "Menghapus (soft delete) aset media yayasan",
  },

  // Modul Jejak Audit & Keamanan (Audit)
  {
    code: "audit.view",
    module: "audit",
    action: "view",
    description: "Melihat riwayat log audit aktivitas dan insiden keamanan",
  },
] as const;

export type SystemPermissionCode = (typeof SYSTEM_PERMISSIONS)[number]["code"];

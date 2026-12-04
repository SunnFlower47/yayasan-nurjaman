# Changelog 0031: Penutupan Kekurangan Fase 2a — Hardening Media, Rate Limit Unggahan, Validasi URL, dan Verifikasi Stack Produksi

- **Tanggal**: 2026-11-25
- **Tipe**: Security / Fix / Test
- **Penulis**: AI Pair Programmer
- **Fase**: Langkah 0 (Penutupan Kekurangan Fase 2a sebelum Fase 2b)

---

## 1. Konteks & Tujuan

Menutup seluruh temuan audit dan celah kelengkapan dari implementasi Fase 2a sebelum memulai Fase 2b (Manajemen Pengguna & Peran):

1. Menambah validasi URL aman (`http:`/`https:` saja, menolak `javascript:`, `data:`, `vbscript:`, `file:`) pada `mapUrl` dan `foundation_social_links.url`.
2. Memperketat `LocalStorageProvider` untuk menolak mutlak path traversal (`../`, `..\\`, null byte, subdirektori) serta serangan symlink (_directory junction_ & _file symlink_), serta mengikat konfigurasi `UPLOAD_PUBLIC_DIR` dan `UPLOAD_PRIVATE_DIR` dari variabel lingkungan tervalidasi Zod (`env.ts`).
3. Menjamin endpoint dev `/uploads/[...path]` mengembalikan HTTP `404` di lingkungan produksi dan menolak sibling traversal serta symlink.
4. Menambahkan pembatasan laju (_rate limiting_) persisten PostgreSQL pada unggahan media (`UPLOAD_RATE_LIMIT_MAX = 15` per 15 menit per pengguna & IP).
5. Memastikan `<Image>` untuk `/uploads/...` menggunakan `unoptimized` (karena berkas sudah diproses ulang oleh `sharp` saat unggah) sehingga tampil baik di dev maupun di balik reverse proxy Caddy pada stack produksi, serta menyelaraskan batas payload upload `6mb`/`6MB` di `next.config.ts` dan `Caddyfile`.
6. Menambahkan paket pengujian unit, integrasi, dan E2E yang belum ada pada Fase 2a serta memverifikasi stack produksi Docker (`runner` read-only, non-root `uid=1001`, `sharp` native Alpine, Caddy `/uploads/*`, dan proteksi `/admin/media/[id]`).

---

## 2. Rincian Perubahan

- `src/lib/env.ts`: Menambahkan skema Zod opsional tervalidasi untuk `UPLOAD_PUBLIC_DIR` dan `UPLOAD_PRIVATE_DIR`.
- `src/modules/media/providers/local-storage.provider.ts`: Membaca `UPLOAD_PUBLIC_DIR` / `UPLOAD_PRIVATE_DIR` dari env (atau opsi konstruktor terisolasi), menolak eksplisit kunci berkas dengan `..`, `/`, `\`, `\0`, serta memeriksa `lstat`/`realpath` terhadap serangan symlink.
- `src/app/uploads/[...path]/route.ts`: Menolak seluruh permintaan dengan `404` saat `NODE_ENV === "production"`, memperbaiki batas prefix direktori (`+ path.sep`), dan menolak symlink.
- `src/app/admin/media/[id]/route.ts`: Membedakan penolakan `ForbiddenError` (`403`) dari ketiadaan autentikasi (`NEXT_REDIRECT`).
- `src/modules/foundation-profile/schemas/url-validator.ts`, `profile.schema.ts`, `social-link.schema.ts`, `index.ts`: Penolakan protokol URL non-HTTP(S) berbahaya (`javascript:`, `data:`, dll.).
- `src/modules/auth/services/rate-limit.service.ts`: Menambahkan `consumeActionQuota` dan `resetActionQuota` berbasis tabel `rate_limit_counters`.
- `src/modules/media/helpers/validate-image.ts`, `media.service.ts`, `upload-media.action.ts`: Menambahkan `enforceUploadRateLimit` pada aksi unggahan media.
- `src/modules/foundation-profile/lib/action-guard.ts` & `actions/*.ts`, `services/profile.service.ts`: Memusatkan guard `guardProfileUpdateAction`, menangani `ForbiddenError` secara terstruktur di Server Actions, dan memindahkan `revalidateTag` ke lapisan Action.
- `src/components/layout/AdminSidebar.tsx`, `src/app/(public)/masuk/page.tsx`, `src/modules/foundation-profile/components/ProfileMediaTab.tsx`, `ProfileManagementView.tsx`: Menambahkan `unoptimized` untuk path `/uploads/*`, penanganan galat ramah saat ukuran melebihi batas payload server, serta `router.refresh()` setelah simpan profil.
- `next.config.ts`, `Dockerfile`, `docker-compose.prod.yml`, `docker/caddy/Caddyfile`: Menambahkan `sharp` ke `serverExternalPackages`, membuat `/var/data/uploads_*` berizin `nextjs:nodejs` di image `runner`, menyelaraskan batas body `6mb`/`6MB`, serta menyetel env dir upload di Compose produksi.
- `prisma/seed.ts`: Menambahkan pemetaan saran `profile.view`, `profile.update`, `media.view`, dan `media.upload` pada peran `KETUA` dan `SEKRETARIS` (ditandai `perlu ditinjau pemilik`).
- `tests/unit/media-validation.test.ts`, `tests/integration/profile-media.test.ts`, `tests/e2e/profile-management.spec.ts`: Menutup seluruh skenario uji unit, integrasi, dan E2E yang tertunda dari Fase 2a.

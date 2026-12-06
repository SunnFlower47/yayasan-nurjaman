# Arah Desain Antarmuka (Design Direction) — Yayasan Nurjaman

_Status: Rujukan Normatif Desain (Tahap 2) · Maks. 200 baris · Berkas sumber: `src/styles/tokens.css`, `src/styles/globals.css`, `src/app/layout.tsx`._

---

## 1. Karakter & Anti-Gimik (Anti AI-Slop)

Antarmuka mencerminkan kewibawaan lembaga sosial-keagamaan & akuntabilitas publik ISAK 35: **tenang, terstruktur, tegas, dan terbaca cepat**.
**Larangan mutlak**: tidak ada gradien ungu/biru-pink, tidak ada glassmorphism (`backdrop-blur`), tidak ada blob dekoratif, tidak ada emoji sebagai ikon, tidak ada kartu fitur 3-kolom generik, tidak ada statistik/testimoni palsu, dan tidak ada `rounded-2xl`/`rounded-3xl` atau `shadow-xl` pada kartu statis.

---

## 2. Palet Warna & Matriks Kontras WCAG AA

Seluruh komponen wajib memanggil CSS variable dari `tokens.css` (bukan nilai hex hardcoded di JSX). Warna diturunkan dari logo resmi (`#29c668` emblem pohon, `#ffff00` cincin luar, `#020202` garis, `#ff4745` sasaran):

- **Hijau Utama (`--primary`)**: `#187a41` (hover `#186036`, permukaan lunak `--primary-50: #eefbf3`). Dipilih menggantikan `#1b9b4f` agar teks putih memenuhi kontras AA normal (`>= 4.5:1`). Hijau emblem `#29c668` hanya dipakai untuk ornamen non-teks/ikon pada latar gelap.
- **Kuning Logo (`--accent-yellow`)**: `#ffff00` / `#facc15` — **hanya aksen hemat** (lencana khusus, penanda baris highlight, garis tepi 2px). Dilarang keras memakai teks putih di atas kuning atau latar kuning seluas panel.
- **Netral Hangat (Stone)**: `--background: #ffffff`, permukaan halaman `--neutral-50: #fafaf9`, kartu `--card: #ffffff`, garis batas `--border: #e7e5e4`, teks utama `--foreground: #1c1917`, teks sekunder `--muted-foreground: #57534e`.
- **Semantik**: Sukses (`#16a34a` / permukaan `#f0fdf4`), Peringatan (`#a16207` di `#fffbeb`, batas `#fde68a`), Bahaya (`#dc2626` / permukaan `#fef2f2`), Info (`#0369a1` / permukaan `#f0f9ff`).

| Pasangan Warna                    | Teks      | Latar     | Rasio Kontras | Status    |
| :-------------------------------- | :-------- | :-------- | :-----------: | :-------- |
| Teks utama di permukaan           | `#1c1917` | `#ffffff` | **17.49 : 1** | Lulus AAA |
| Teks sekunder di permukaan        | `#57534e` | `#ffffff` | **7.63 : 1**  | Lulus AAA |
| Tombol primer & teks putih        | `#ffffff` | `#187a41` | **5.39 : 1**  | Lulus AA  |
| Tombol bahaya & teks putih        | `#ffffff` | `#dc2626` | **4.83 : 1**  | Lulus AA  |
| Lencana info & teks putih         | `#ffffff` | `#0369a1` | **5.93 : 1**  | Lulus AA  |
| Lencana kuning aksen (teks gelap) | `#1c1917` | `#facc15` | **11.42 : 1** | Lulus AAA |
| Alert peringatan (`warning-800`)  | `#854d0e` | `#fefde8` | **6.66 : 1**  | Lulus AA  |
| Alert bahaya (`danger-800`)       | `#991b1b` | `#fef2f2` | **7.60 : 1**  | Lulus AAA |

---

## 3. Tipografi (Maks. 2 Keluarga Font, Self-Hosted)

Dimuat eksklusif lewat `next/font/google` (terbundel self-hosted saat build tanpa permintaan CDN runtime; `font-src 'self' data:` di CSP):

1. **Serif Kelembagaan (`Source Serif 4`, `--font-serif`)**: Judul halaman utama (`h1` panel & halaman auth), tajuk kop cetak A4, dan kutipan publik.
2. **Sans Antarmuka (`Plus Jakarta Sans`, `--font-sans`)**: Seluruh body, label form, navigasi, tombol, tabel data.

Skala ukuran: `text-xs` (12px metadata/badge), `text-sm` (14px default UI/form/tabel), `text-base` (16px subjudul kartu), `text-xl`/`text-2xl` (20–24px `h1` admin). **Aturan angka**: seluruh nominal Rupiah, NIK tersamar, nomor anggota/KTA, tanggal, dan jam audit wajib memakai kelas `.tabular-nums`.

---

## 4. Jarak, Radius, Elevasi, Ikon & Gerak

- **Skala Jarak (Grid 4px & 8px)**: `4px` (`gap-1`), `8px` (`gap-2`), `12px` (`gap-3`), `16px` (`p-4`), `24px` (`p-6` antar seksi), `32px` (`p-8` desktop shell).
- **Skala Radius Terkendali**: `rounded-sm` (4px: badge/chip/checkbox), `rounded-md` (6px: tombol, input, item navigasi), `rounded-lg` (8px: kartu, tabel, dialog, panel).
- **Hierarki Tanpa Bayangan Berat**: Kartu dan panel memakai batas `border border-border` (`1px solid #e7e5e4`) dan selisih latar (`#fafaf9` vs `#ffffff`), **bukan `shadow`**. Bayangan (`--shadow-lg`) **hanya** untuk elemen melayang: `Dialog`, `DropdownMenu`, `Popover`, `Tooltip`, `Toast`, dan drawer mobile.
- **Ikon**: Hanya `lucide-react` dengan `strokeWidth={1.75}` (ukuran `16px` di tombol/navigasi, `20px` di `PageHeader`).
- **Gerak**: Transisi warna/opasitas singkat (`150ms cubic-bezier(0.16, 1, 0.3, 1)`). Wajib aturan global `@media (prefers-reduced-motion: reduce)` yang mematikan animasi/transisi berlebih.

---

## 5. Tata Letak Shell, Pola Halaman & Kepadatan Tabel

- **Shell Panel Admin**:
  - **Sidebar Kiri (256px desktop, Drawer overlay `< 1024px`)** terkelompok dalam 5 grup: _Utama_ (Ringkasan), _Kelembagaan_ (Profil Yayasan), _Keanggotaan_ (Anggota, Master Jabatan), _Tata Kelola & Akses_ (Pengguna, Peran & Izin, Jejak Audit), dan _Akun_ (Keamanan 2FA, Ganti Sandi). Item aktif wajib memiliki latar lunak `--primary-50`, batas/aksen kiri `--primary`, teks `--primary-800`, serta atribut `aria-current="page"`.
  - **Header Atas**: Tombol buka menu pada `< 1024px`, `Breadcrumb` lokasi aktif (desktop), identitas pengguna (`nama`, `@username`, `StatusBadge` peran), dan tombol **Keluar**. Tanpa `backdrop-blur`.
- **Pola Halaman Standar**:
  - **Daftar (`List`)**: `Breadcrumb` → `PageHeader` (ikon + judul `h1` serif + deskripsi + maksimal 1 tombol primer di kanan) → toolbar filter terpadu (`Input` cari + `Select` filter + toggle kepadatan tabel) → `DataTable` (wadah `overflow-x-auto` untuk mobile/tablet, paginasi di footer) → `EmptyState` dengan CTA bila kosong.
  - **Detail (`Detail`)**: `Breadcrumb` → `PageHeader` → grid 2-kolom (`lg:grid-cols-12`, profil/metadata utama 7 kol, kartu status/aksi sensitif 5 kol) + tab/panel riwayat di bawah.
  - **Form & Auth (`/masuk`, `/ganti-password`, `/2fa/*`)**: Satu kartu tenang (`max-w-md`, batas `1px`, logo & nama yayasan dinamis di atas, `FormField` seragam, instruksi langkah demi langkah jelas).
  - **Dasbor (`/admin`)**: Hanya menampilkan data nyata dari basis data (jumlah anggota aktif, KTA belum dibuat, pengguna aktif, aktivitas audit terbaru) dalam `SummaryCard` serta tautan cepat sesuai izin peran.
- **Dua Mode Kepadatan Tabel (`DataTable`)**:
  - `comfortable` (`py-3 px-4`): Direktori Anggota, Pengguna, Master Jabatan.
  - `dense` (`py-2 px-3 text-xs`): Jejak Audit, Matriks Peran, dan modul akuntansi/jurnal Fase 4+.
  - Kolom nominal/angka **rata kanan** (`text-right tabular-nums`), header kolom tidak membungkus canggung, tombol `Aksi` rata kanan atau menu dropdown ringkas.

---

## 6. Gaya Bahasa UI (Bahasa Indonesia Baku)

- Seluruh label antarmuka, tombol, pesan validasi, status (`Aktif`, `Nonaktif`, `Belum Dibuat`, `Sudah Terbit`), dan halaman galat (`403`, `404`, `500`) memakai **Bahasa Indonesia baku** yang ringkas, aktif, dan konsisten (tidak memakai _"Username/Password"_ melainkan **"Nama Pengguna"** & **"Kata Sandi"**; format tanggal `id-ID`).
- Dialog konfirmasi destruktif wajib menyebut **nama spesifik objek** yang terdampak (mis. _"Hapus Anggota Ahmad Nurjaman?"_).

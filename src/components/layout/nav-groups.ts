import {
  BookMarked,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  CalendarRange,
  FileSpreadsheet,
  History,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Scale,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users,
  UsersRound,
  Wallet,
} from "lucide-react";
import type { BreadcrumbItem } from "@/components/shared";
import type { SystemPermissionCode } from "@/modules/auth";

export interface NavItemDef {
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
  permission?: SystemPermissionCode | undefined;
  anyPermissions?: SystemPermissionCode[] | undefined;
  children?: NavItemDef[] | undefined;
}

export interface NavGroupDef {
  id: string;
  label: string;
  items: NavItemDef[];
}

export const ADMIN_NAV_GROUPS: NavGroupDef[] = [
  {
    id: "utama",
    label: "Utama",
    items: [{ name: "Ringkasan", href: "/admin", icon: LayoutDashboard }],
  },
  {
    id: "operasional",
    label: "Operasional",
    items: [
      {
        name: "Anggota",
        href: "/admin/anggota",
        icon: UsersRound,
        permission: "members.view",
      },
      {
        name: "Master Jabatan",
        href: "/admin/jabatan",
        icon: Briefcase,
        permission: "positions.manage",
      },
      {
        name: "Keuangan",
        href: "/admin/keuangan/transaksi",
        icon: Wallet,
        anyPermissions: ["finance.view", "coa.view"],
        children: [
          {
            name: "Transaksi",
            href: "/admin/keuangan/transaksi",
            icon: Wallet,
            permission: "finance.view",
          },
          {
            name: "Jurnal Umum",
            href: "/admin/keuangan/jurnal",
            icon: BookOpen,
            permission: "finance.view",
          },
          {
            name: "Buku Besar",
            href: "/admin/keuangan/buku-besar",
            icon: BookMarked,
            permission: "finance.view",
          },
          {
            name: "Neraca Saldo",
            href: "/admin/keuangan/neraca-saldo",
            icon: Scale,
            permission: "finance.view",
          },
          {
            name: "Bagan Akun & Kas",
            href: "/admin/keuangan/akun",
            icon: Landmark,
            permission: "coa.view",
          },
          {
            name: "Dana Terikat",
            href: "/admin/keuangan/dana-terikat",
            icon: ShieldAlert,
            permission: "finance.view",
          },
          {
            name: "Anggaran",
            href: "/admin/keuangan/anggaran",
            icon: Calculator,
            permission: "finance.view",
          },
          {
            name: "Tahun & Periode",
            href: "/admin/keuangan/periode",
            icon: CalendarRange,
            permission: "finance.view",
          },
        ],
      },
      {
        name: "Ekspor & Impor",
        href: "/admin/ekspor-impor",
        icon: FileSpreadsheet,
        anyPermissions: ["members.export", "members.import", "finance.view"],
      },
    ],
  },
  {
    id: "administrasi",
    label: "Administrasi",
    items: [
      {
        name: "Profil Yayasan",
        href: "/admin/profil-yayasan",
        icon: Building2,
        permission: "profile.view",
      },
      {
        name: "Pengguna",
        href: "/admin/pengguna",
        icon: Users,
        permission: "users.view",
      },
      {
        name: "Peran & Izin",
        href: "/admin/peran",
        icon: ShieldCheck,
        permission: "roles.view",
      },
      {
        name: "Jejak Audit",
        href: "/admin/audit",
        icon: History,
        permission: "audit.view",
      },
      {
        name: "Pengaturan",
        href: "/admin/pengaturan",
        icon: Settings,
        permission: "settings.view",
      },
    ],
  },
  {
    id: "akun",
    label: "Akun Saya",
    items: [
      { name: "Keamanan 2FA", href: "/admin/keamanan", icon: Shield },
      { name: "Ganti Sandi", href: "/ganti-password", icon: KeyRound },
    ],
  },
];

export function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function canSeeNavItem(item: NavItemDef, permissions: string[]): boolean {
  if (item.anyPermissions && item.anyPermissions.length > 0) {
    return item.anyPermissions.some((p) => permissions.includes(p));
  }
  return !item.permission || permissions.includes(item.permission);
}

const SEGMENT_LABELS: Record<string, string> = {
  admin: "Panel",
  "profil-yayasan": "Profil Yayasan",
  "ekspor-impor": "Ekspor & Impor",
  anggota: "Anggota",
  tambah: "Tambah Data",
  impor: "Impor CSV",
  cetak: "Cetak Daftar",
  jabatan: "Master Jabatan",
  keuangan: "Keuangan",
  transaksi: "Transaksi",
  jurnal: "Jurnal Umum",
  "buku-besar": "Buku Besar",
  "neraca-saldo": "Neraca Saldo",
  akun: "Bagan Akun & Kas",
  "dana-terikat": "Dana Terikat",
  "donasi-non-kas": "Donasi Non-Kas",
  anggaran: "Anggaran",
  periode: "Tahun & Periode",
  kategori: "Kategori",
  pihak: "Pihak & Donor",
  "kebijakan-approval": "Kebijakan Approval",
  pengguna: "Pengguna",
  peran: "Peran & Izin",
  audit: "Jejak Audit",
  pengaturan: "Pengaturan",
  keamanan: "Keamanan 2FA",
};

export function buildAdminBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length <= 1) return [{ label: "Ringkasan" }];

  const items: BreadcrumbItem[] = [{ label: "Ringkasan", href: "/admin" }];
  let acc = "";
  for (let i = 0; i < parts.length; i += 1) {
    const seg = parts[i];
    if (!seg) continue;
    acc += `/${seg}`;
    if (i === 0 && seg === "admin") continue;
    const isUuid = /^[0-9a-f-]{32,}$/i.test(seg);
    const label = isUuid ? "Rincian" : (SEGMENT_LABELS[seg] ?? seg);
    const isLast = i === parts.length - 1;
    items.push(isLast ? { label } : { label, href: acc });
  }
  return items;
}

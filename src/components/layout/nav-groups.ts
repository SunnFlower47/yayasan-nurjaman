import {
  Briefcase,
  Building2,
  History,
  KeyRound,
  LayoutDashboard,
  Shield,
  ShieldCheck,
  Users,
  UsersRound,
} from "lucide-react";
import type { BreadcrumbItem } from "@/components/shared";
import type { SystemPermissionCode } from "@/modules/auth";

export interface NavItemDef {
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
  permission?: SystemPermissionCode | undefined;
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
    id: "kelembagaan",
    label: "Kelembagaan",
    items: [
      {
        name: "Profil Yayasan",
        href: "/admin/profil-yayasan",
        icon: Building2,
        permission: "profile.view",
      },
    ],
  },
  {
    id: "keanggotaan",
    label: "Keanggotaan",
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
    ],
  },
  {
    id: "tata-kelola",
    label: "Tata Kelola & Akun",
    items: [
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
      { name: "Keamanan 2FA", href: "/admin/keamanan", icon: Shield },
      { name: "Ganti Sandi", href: "/ganti-password", icon: KeyRound },
    ],
  },
];

const SEGMENT_LABELS: Record<string, string> = {
  admin: "Panel",
  "profil-yayasan": "Profil Yayasan",
  anggota: "Anggota",
  tambah: "Tambah Data",
  impor: "Impor CSV",
  cetak: "Cetak Daftar",
  jabatan: "Master Jabatan",
  pengguna: "Pengguna",
  peran: "Peran & Izin",
  audit: "Jejak Audit",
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

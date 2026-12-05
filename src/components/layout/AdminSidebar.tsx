"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  History,
  KeyRound,
  Shield,
  ShieldCheck,
  Building2,
  Users,
  UsersRound,
  Briefcase,
  BookOpen,
  Wallet,
  Settings,
} from "lucide-react";
import clsx from "clsx";
import type { SystemPermissionCode } from "@/modules/auth";

interface NavItem {
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
  permission?: SystemPermissionCode | undefined;
}

const navItems: NavItem[] = [
  { name: "Ringkasan", href: "/admin", icon: LayoutDashboard },
  {
    name: "Profil Yayasan",
    href: "/admin/profil-yayasan",
    icon: Building2,
    permission: "profile.view",
  },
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
    name: "Keuangan & Jurnal",
    href: "/admin/keuangan/jurnal",
    icon: Wallet,
    permission: "finance.view",
  },
  {
    name: "Bagan Akun (COA)",
    href: "/admin/keuangan/akun",
    icon: BookOpen,
    permission: "coa.view",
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
  { name: "Jejak Audit", href: "/admin/audit", icon: History, permission: "audit.view" },
  {
    name: "Pengaturan",
    href: "/admin/pengaturan",
    icon: Settings,
    permission: "settings.view",
  },
  { name: "Keamanan 2FA", href: "/admin/keamanan", icon: Shield },
  { name: "Ganti Sandi", href: "/ganti-password", icon: KeyRound },
];

export function AdminSidebar({
  permissions = [],
  foundationName = "Yayasan Nurjaman",
  logoUrl,
}: {
  permissions?: string[] | undefined;
  foundationName?: string | undefined;
  logoUrl?: string | null | undefined;
}) {
  const pathname = usePathname();

  const visibleNavItems = navItems.filter((item) => {
    if (!item.permission) return true;
    return permissions.includes(item.permission);
  });

  return (
    <aside className="flex min-h-screen w-64 shrink-0 flex-col justify-between border-r border-stone-200 bg-white">
      <div>
        <div className="flex items-center gap-3 border-b border-stone-100 px-6 py-5">
          <div className="shadow-xs relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-emerald-800 text-white">
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt="Logo"
                fill
                unoptimized={logoUrl.startsWith("/uploads/")}
                className="object-contain p-1"
                sizes="40px"
              />
            ) : (
              <Shield className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <span className="block truncate text-sm font-bold leading-tight text-stone-900">
              {foundationName}
            </span>
            <span className="block text-xs font-medium text-stone-500">
              Panel Pengurus
            </span>
          </div>
        </div>

        <nav aria-label="Navigasi Utama Panel" className="space-y-1 p-4">
          <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-stone-400">
            Menu Utama
          </p>
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/admin" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-emerald-50 font-semibold text-emerald-900"
                    : "text-stone-600 hover:bg-stone-50 hover:text-stone-900"
                )}
              >
                <Icon
                  className={clsx(
                    "h-4 w-4",
                    isActive ? "text-emerald-700" : "text-stone-400"
                  )}
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-stone-100 p-4 text-center text-xs text-stone-400">
        Panel Tata Kelola Kelembagaan
      </div>
    </aside>
  );
}

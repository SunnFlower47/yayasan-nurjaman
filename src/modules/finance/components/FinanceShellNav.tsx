"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

interface TabItem {
  label: string;
  href: string;
  show: boolean;
}

export function FinanceShellNav({
  canViewCoa,
  canViewFinance,
}: {
  canViewCoa: boolean;
  canViewFinance: boolean;
}) {
  const pathname = usePathname();
  const tabs: TabItem[] = [
    { label: "Transaksi", href: "/admin/keuangan/transaksi", show: canViewFinance },
    { label: "Jurnal Umum", href: "/admin/keuangan/jurnal", show: canViewFinance },
    { label: "Dana Terikat", href: "/admin/keuangan/dana-terikat", show: canViewFinance },
    {
      label: "Donasi Non-Kas",
      href: "/admin/keuangan/donasi-non-kas",
      show: canViewFinance,
    },
    { label: "Anggaran", href: "/admin/keuangan/anggaran", show: canViewFinance },
    { label: "Buku Besar", href: "/admin/keuangan/buku-besar", show: canViewFinance },
    { label: "Neraca Saldo", href: "/admin/keuangan/neraca-saldo", show: canViewFinance },
    { label: "Bagan Akun & Kas", href: "/admin/keuangan/akun", show: canViewCoa },
    { label: "Kategori", href: "/admin/keuangan/kategori", show: canViewFinance },
    { label: "Pihak & Donor", href: "/admin/keuangan/pihak", show: canViewFinance },
    {
      label: "Approval",
      href: "/admin/keuangan/kebijakan-approval",
      show: canViewFinance,
    },
    { label: "Tahun & Periode", href: "/admin/keuangan/periode", show: canViewFinance },
  ];

  return (
    <nav
      aria-label="Navigasi Modul Keuangan"
      className="flex flex-wrap gap-1.5 border-b border-stone-200 pb-3"
    >
      {tabs
        .filter((t) => t.show)
        .map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={clsx(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                active
                  ? "bg-emerald-800 text-white"
                  : "bg-stone-100 text-stone-700 hover:bg-stone-200"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
    </nav>
  );
}

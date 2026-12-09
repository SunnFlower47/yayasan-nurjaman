import Link from "next/link";
import {
  Briefcase,
  Building2,
  FileSpreadsheet,
  History,
  IdCard,
  Key,
  Settings,
  ShieldCheck,
  Users,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { can, type SystemPermissionCode } from "@/modules/auth";
import type { AuditLogRecord } from "@/modules/audit";
import { EmptyState, StatusBadge, SummaryCard } from "@/components/shared";

export interface QuickLinkItem {
  href: string;
  title: string;
  desc: string;
  icon: LucideIcon;
}

function formatShortTime(d: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(d));
}

export function buildQuickLinks(permissions: string[]): QuickLinkItem[] {
  const candidates: Array<{ perm?: SystemPermissionCode; item: QuickLinkItem }> = [
    {
      perm: "profile.view",
      item: {
        href: "/admin/profil-yayasan",
        title: "Profil Yayasan",
        desc: "Identitas resmi, legalitas hukum, dan visi-misi",
        icon: Building2,
      },
    },
    {
      perm: "members.view",
      item: {
        href: "/admin/anggota",
        title: "Data Anggota",
        desc: "Direktori anggota, jabatan, NIK tersamar, dan KTA",
        icon: UsersRound,
      },
    },
    {
      perm: "finance.view",
      item: {
        href: "/admin/keuangan/transaksi",
        title: "Keuangan & Pembukuan",
        desc: "Transaksi operasional, jurnal ISAK 35, buku besar, dan neraca saldo",
        icon: Wallet,
      },
    },
    {
      perm: "members.export",
      item: {
        href: "/admin/ekspor-impor",
        title: "Pusat Ekspor & Impor",
        desc: "Unduh laporan CSV, Excel, PDF, Word, cetak langsung, serta impor CSV",
        icon: FileSpreadsheet,
      },
    },
    {
      perm: "positions.manage",
      item: {
        href: "/admin/jabatan",
        title: "Master Jabatan",
        desc: "Kelola struktur jabatan pembina, pengurus, dan pengawas",
        icon: Briefcase,
      },
    },
    {
      perm: "users.view",
      item: {
        href: "/admin/pengguna",
        title: "Manajemen Pengguna",
        desc: "Kelola akun pengurus, peran, dan status 2FA",
        icon: Users,
      },
    },
    {
      perm: "roles.view",
      item: {
        href: "/admin/peran",
        title: "Peran & Izin",
        desc: "Matriks kewenangan peran sistem",
        icon: ShieldCheck,
      },
    },
    {
      perm: "audit.view",
      item: {
        href: "/admin/audit",
        title: "Jejak Audit Aktivitas",
        desc: "Riwayat log aktivitas sistem append-only",
        icon: History,
      },
    },
    {
      perm: "settings.view",
      item: {
        href: "/admin/pengaturan",
        title: "Pengaturan Sistem",
        desc: "Format penomoran KTA otomatis dan konfigurasi operasional",
        icon: Settings,
      },
    },
    {
      item: {
        href: "/ganti-password",
        title: "Pembaruan Kata Sandi",
        desc: "Perbarui kata sandi akun Anda secara berkala",
        icon: Key,
      },
    },
  ];
  return candidates
    .filter((entry) => !entry.perm || can(permissions, entry.perm))
    .map((entry) => entry.item);
}

export function DashboardSummaryGrid({
  canMembers,
  canUsers,
  activeMembers,
  notIssuedKta,
  activeUsers,
}: {
  canMembers: boolean;
  canUsers: boolean;
  activeMembers: number | null;
  notIssuedKta: number | null;
  activeUsers: number | null;
}) {
  if (!canMembers && !canUsers) return null;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {canMembers && (
        <SummaryCard
          label="Anggota Aktif"
          value={activeMembers ?? 0}
          helperText="Tercatat aktif di direktori anggota"
          icon={<UsersRound className="h-4 w-4" aria-hidden="true" />}
          accent="primary"
        />
      )}
      {canMembers && (
        <SummaryCard
          label="KTA Belum Dibuat"
          value={notIssuedKta ?? 0}
          helperText="Anggota belum berstatus KTA terbit"
          icon={<IdCard className="h-4 w-4" aria-hidden="true" />}
          accent="warning"
        />
      )}
      {canUsers && (
        <SummaryCard
          label="Pengguna Aktif"
          value={activeUsers ?? 0}
          helperText="Akun pengurus aktif yang dapat masuk"
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
        />
      )}
    </div>
  );
}

export function QuickLinksSection({ links }: { links: QuickLinkItem[] }) {
  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5 lg:col-span-7">
      <h2 className="font-serif text-base font-bold text-foreground">
        Akses Cepat Pengurus
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="hover:bg-primary-50/40 flex items-start gap-3 rounded-md border border-border p-3.5 transition-colors hover:border-primary-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-primary-200 bg-primary-50 text-primary-800">
                <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{item.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {item.desc}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function RecentAuditSection({ logs }: { logs: AuditLogRecord[] }) {
  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5 lg:col-span-5">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-base font-bold text-foreground">
          Aktivitas Audit Terakhir
        </h2>
        <Link
          href="/admin/audit"
          className="text-xs font-semibold text-primary hover:underline"
        >
          Lihat Semua
        </Link>
      </div>
      {logs.length === 0 ? (
        <EmptyState
          title="Belum ada aktivitas tercatat"
          description="Log perubahan sistem akan muncul di sini."
        />
      ) : (
        <ul className="divide-y divide-border">
          {logs.map((log) => (
            <li key={log.id} className="flex items-start justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <StatusBadge variant="neutral">{log.action}</StatusBadge>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {log.actor?.name ?? "Sistem"} · {log.entityType}
                </p>
              </div>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                {formatShortTime(log.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

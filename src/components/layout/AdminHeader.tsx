"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { LogOut, Menu, User } from "lucide-react";
import { Breadcrumb, Button, StatusBadge } from "@/components/shared";
import { buildAdminBreadcrumbs } from "./nav-groups";

interface AdminHeaderProps {
  user: {
    name: string;
    username: string;
  };
  roles: Array<{
    code: string;
    name: string;
  }>;
  mobileOpen: boolean;
  onOpenMobileMenu: () => void;
  onLogout: () => Promise<void>;
}

export function AdminHeader({
  user,
  roles,
  mobileOpen,
  onOpenMobileMenu,
  onLogout,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const breadcrumbs = buildAdminBreadcrumbs(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-6 print:hidden">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          aria-expanded={mobileOpen}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-input bg-background text-foreground hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
        >
          <Menu className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
        <div className="hidden min-w-0 md:block">
          <Breadcrumb items={breadcrumbs} />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden items-center gap-2 sm:flex">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-neutral-100 text-muted-foreground">
            <User className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="text-right">
            <span className="block max-w-[140px] truncate text-xs font-semibold leading-tight text-foreground">
              {user.name}
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">
              @{user.username}
            </span>
          </div>
          <div className="hidden items-center gap-1 lg:flex">
            {roles.slice(0, 2).map((r) => (
              <StatusBadge key={r.code} variant="primary">
                {r.name}
              </StatusBadge>
            ))}
          </div>
        </div>

        <form action={onLogout}>
          <Button type="submit" variant="outline" size="sm">
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Keluar</span>
          </Button>
        </form>
      </div>
    </header>
  );
}

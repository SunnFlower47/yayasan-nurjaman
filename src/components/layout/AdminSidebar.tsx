"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { cn } from "@/lib/class-names";
import { ADMIN_NAV_GROUPS, canSeeNavItem, isRouteActive } from "./nav-groups";
import { SidebarCollapsibleItem, SidebarNavItem } from "./SidebarNavItems";

interface AdminSidebarProps {
  permissions: string[];
  foundationName: string;
  logoUrl?: string | null | undefined;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

function SidebarBrandBar({
  effectiveLogo,
  foundationName,
  collapsed,
  onToggleCollapse,
  onCloseMobile,
}: {
  effectiveLogo: string;
  foundationName: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}) {
  return (
    <div
      className={cn(
        "flex h-16 shrink-0 items-center border-b border-border bg-card",
        collapsed ? "justify-center px-2" : "justify-between gap-2 px-4"
      )}
    >
      <Link
        href="/admin"
        onClick={onCloseMobile}
        className={cn(
          "flex min-w-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          collapsed && "justify-center"
        )}
      >
        <div className="relative h-9 w-9 shrink-0">
          <Image
            src={effectiveLogo}
            alt={`Logo ${foundationName}`}
            fill
            sizes="36px"
            unoptimized={effectiveLogo.startsWith("/uploads/")}
            className="object-contain"
          />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <span className="block truncate text-sm font-bold leading-tight text-foreground">
              {foundationName}
            </span>
            <span className="block text-[11px] font-medium text-muted-foreground">
              Panel Pengurus
            </span>
          </div>
        )}
      </Link>

      {!collapsed && (
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Ciutkan sidebar ke ikon"
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-neutral-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex"
        >
          <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        onClick={onCloseMobile}
        aria-label="Tutup menu navigasi"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-neutral-100 hover:text-foreground lg:hidden"
      >
        <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}

export function AdminSidebar({
  permissions,
  foundationName,
  logoUrl,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const effectiveLogo = logoUrl || "/brand/logo-yayasan-nurjaman.png";

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  function handleSelectHref(href: string, active: boolean) {
    if (!active) setPendingHref(href);
    onCloseMobile();
  }

  return (
    <aside
      aria-label="Navigasi panel pengurus"
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border bg-card transition-all duration-150 lg:static lg:z-auto lg:h-full",
        mobileOpen ? "translate-x-0 shadow-lg" : "-translate-x-full lg:translate-x-0",
        collapsed ? "lg:w-16" : "w-64"
      )}
    >
      {pendingHref && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-[70] h-0.5 animate-pulse bg-primary"
        />
      )}

      <SidebarBrandBar
        effectiveLogo={effectiveLogo}
        foundationName={foundationName}
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        onCloseMobile={onCloseMobile}
      />

      <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-4">
        {ADMIN_NAV_GROUPS.map((group, groupIdx) => {
          const items = group.items.filter((item) => canSeeNavItem(item, permissions));
          if (items.length === 0) return null;
          return (
            <div
              key={group.id}
              className={cn(
                "space-y-1",
                groupIdx > 0 && "border-border/60 border-t pt-3"
              )}
            >
              {!collapsed && (
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </p>
              )}
              {items.map((item) => {
                if (item.children && item.children.length > 0) {
                  return (
                    <SidebarCollapsibleItem
                      key={item.name}
                      item={item}
                      pathname={pathname}
                      permissions={permissions}
                      pendingHref={pendingHref}
                      collapsed={collapsed}
                      onSelectHref={handleSelectHref}
                    />
                  );
                }
                const active = isRouteActive(pathname, item.href);
                return (
                  <SidebarNavItem
                    key={item.href}
                    item={item}
                    active={active}
                    pending={pendingHref === item.href && !active}
                    collapsed={collapsed}
                    onNavigate={() => handleSelectHref(item.href, active)}
                  />
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-border p-2.5">
        {collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Perluas sidebar"
            className="hidden h-9 w-full items-center justify-center rounded-md text-muted-foreground hover:bg-neutral-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:flex"
          >
            <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        ) : (
          <p className="px-2 py-1 text-[11px] text-muted-foreground">
            Tata Kelola Yayasan
          </p>
        )}
      </div>
    </aside>
  );
}

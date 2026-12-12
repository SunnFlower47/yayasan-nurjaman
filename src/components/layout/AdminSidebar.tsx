"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Loader2, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Tooltip } from "@/components/shared";
import { cn } from "@/lib/class-names";
import { ADMIN_NAV_GROUPS, type NavItemDef } from "./nav-groups";

interface AdminSidebarProps {
  permissions: string[];
  foundationName: string;
  logoUrl?: string | null | undefined;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function canSeeNavItem(item: NavItemDef, permissions: string[]): boolean {
  if (item.anyPermissions && item.anyPermissions.length > 0) {
    return item.anyPermissions.some((p) => permissions.includes(p));
  }
  return !item.permission || permissions.includes(item.permission);
}

function resolveNavIconClass(active: boolean, pending: boolean): string {
  if (pending) return "animate-spin text-primary";
  return active ? "text-primary" : "text-muted-foreground";
}

function SidebarNavItem({
  item,
  active,
  pending,
  collapsed,
  onNavigate,
}: {
  item: NavItemDef;
  active: boolean;
  pending: boolean;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  const Icon = pending ? Loader2 : item.icon;
  const highlighted = active || pending;
  const linkEl = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-busy={pending || undefined}
      aria-label={collapsed ? item.name : undefined}
      className={cn(
        "flex items-center rounded-md border-l-2 py-2 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        collapsed ? "justify-center px-2" : "gap-3 px-3",
        highlighted
          ? "border-primary bg-primary-50 font-semibold text-primary-900"
          : "border-transparent font-medium text-neutral-700 hover:bg-neutral-100 hover:text-foreground"
      )}
    >
      <Icon
        className={cn("h-4 w-4 shrink-0", resolveNavIconClass(active, pending))}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      {!collapsed && <span className="truncate">{item.name}</span>}
    </Link>
  );

  if (!collapsed) return linkEl;
  return (
    <Tooltip content={item.name} side="right">
      {linkEl}
    </Tooltip>
  );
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

      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {ADMIN_NAV_GROUPS.map((group) => {
          const items = group.items.filter((item) => canSeeNavItem(item, permissions));
          if (items.length === 0) return null;
          return (
            <div key={group.id} className="space-y-1">
              {!collapsed && (
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </p>
              )}
              {items.map((item) => {
                const active = isRouteActive(pathname, item.href);
                return (
                  <SidebarNavItem
                    key={item.href}
                    item={item}
                    active={active}
                    pending={pendingHref === item.href && !active}
                    collapsed={collapsed}
                    onNavigate={() => {
                      if (!active) setPendingHref(item.href);
                      onCloseMobile();
                    }}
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

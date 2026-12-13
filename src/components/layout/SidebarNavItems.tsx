"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Loader2 } from "lucide-react";
import { Tooltip } from "@/components/shared";
import { cn } from "@/lib/class-names";
import { canSeeNavItem, isRouteActive, type NavItemDef } from "./nav-groups";

function resolveNavIconClass(active: boolean, pending: boolean): string {
  if (pending) return "animate-spin text-primary";
  return active ? "text-primary" : "text-muted-foreground";
}

function resolveNavLinkClass(opts: {
  compact: boolean;
  collapsed: boolean;
  highlighted: boolean;
}): string {
  return cn(
    "flex items-center rounded-md border-l-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    opts.compact ? "py-1.5 text-[13px]" : "py-2 text-sm",
    opts.collapsed ? "justify-center px-2" : "gap-2.5 px-3",
    opts.highlighted
      ? "border-primary bg-primary-50 font-semibold text-primary-900"
      : "border-transparent font-medium text-neutral-700 hover:bg-neutral-100 hover:text-foreground"
  );
}

export function SidebarNavItem({
  item,
  active,
  pending,
  collapsed,
  compact,
  onNavigate,
}: {
  item: NavItemDef;
  active: boolean;
  pending: boolean;
  collapsed: boolean;
  compact?: boolean | undefined;
  onNavigate: () => void;
}) {
  const Icon = pending ? Loader2 : item.icon;
  const isCompact = Boolean(compact);
  const linkEl = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-busy={pending || undefined}
      aria-label={collapsed ? item.name : undefined}
      className={resolveNavLinkClass({
        compact: isCompact,
        collapsed,
        highlighted: active || pending,
      })}
    >
      <Icon
        className={cn(
          isCompact ? "h-3.5 w-3.5 shrink-0" : "h-4 w-4 shrink-0",
          resolveNavIconClass(active, pending)
        )}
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

function SidebarSubmenuList({
  panelId,
  items,
  pathname,
  pendingHref,
  onSelectHref,
}: {
  panelId: string;
  items: NavItemDef[];
  pathname: string;
  pendingHref: string | null;
  onSelectHref: (href: string, active: boolean) => void;
}) {
  return (
    <div id={panelId} className="ml-4 space-y-0.5 border-l border-border pl-2.5 pt-0.5">
      {items.map((child) => {
        const active = isRouteActive(pathname, child.href);
        return (
          <SidebarNavItem
            key={child.href}
            item={child}
            active={active}
            pending={pendingHref === child.href && !active}
            collapsed={false}
            compact
            onNavigate={() => onSelectHref(child.href, active)}
          />
        );
      })}
    </div>
  );
}

function CollapsibleTriggerButton({
  item,
  panelId,
  hasActiveChild,
  expanded,
  onToggle,
}: {
  item: NavItemDef;
  panelId: string;
  hasActiveChild: boolean;
  expanded: boolean;
  onToggle: () => void;
}) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-controls={panelId}
      className={cn(
        "flex w-full items-center justify-between gap-2 rounded-md border-l-2 px-3 py-2 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        hasActiveChild
          ? "bg-primary-50/70 border-primary font-semibold text-primary-900"
          : "border-transparent font-medium text-neutral-700 hover:bg-neutral-100 hover:text-foreground"
      )}
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <Icon
          className={cn(
            "h-4 w-4 shrink-0",
            hasActiveChild ? "text-primary" : "text-muted-foreground"
          )}
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <span className="truncate">{item.name}</span>
      </span>
      <ChevronRight
        className={cn(
          "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150",
          expanded && "rotate-90 text-foreground"
        )}
        aria-hidden="true"
      />
    </button>
  );
}

export function SidebarCollapsibleItem({
  item,
  pathname,
  permissions,
  pendingHref,
  collapsed,
  onSelectHref,
}: {
  item: NavItemDef;
  pathname: string;
  permissions: string[];
  pendingHref: string | null;
  collapsed: boolean;
  onSelectHref: (href: string, active: boolean) => void;
}) {
  const visibleChildren = (item.children ?? []).filter((c) =>
    canSeeNavItem(c, permissions)
  );
  const firstHref = visibleChildren[0]?.href ?? item.href;
  const hasActiveChild =
    pathname.startsWith("/admin/keuangan") ||
    visibleChildren.some((c) => isRouteActive(pathname, c.href));
  const [expanded, setExpanded] = useState(hasActiveChild);

  useEffect(() => {
    if (hasActiveChild) setExpanded(true);
  }, [hasActiveChild]);

  if (visibleChildren.length === 0) return null;

  if (collapsed) {
    return (
      <SidebarNavItem
        item={{ ...item, href: firstHref }}
        active={hasActiveChild}
        pending={pendingHref === firstHref && !hasActiveChild}
        collapsed
        onNavigate={() => onSelectHref(firstHref, hasActiveChild)}
      />
    );
  }

  const panelId = `sidebar-submenu-${item.name.toLowerCase().replace(/\s+/g, "-")}`;

  return (
    <div className="space-y-1">
      <CollapsibleTriggerButton
        item={item}
        panelId={panelId}
        hasActiveChild={hasActiveChild}
        expanded={expanded}
        onToggle={() => setExpanded((prev) => !prev)}
      />

      {expanded && (
        <SidebarSubmenuList
          panelId={panelId}
          items={visibleChildren}
          pathname={pathname}
          pendingHref={pendingHref}
          onSelectHref={onSelectHref}
        />
      )}
    </div>
  );
}

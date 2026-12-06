import React from "react";
import { cn } from "@/lib/class-names";

export type BadgeVariant =
  "neutral" | "primary" | "success" | "warning" | "danger" | "info" | "accent";

export interface StatusBadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string | undefined;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-neutral-100 text-neutral-800 border-border",
  primary: "bg-primary-50 text-primary-800 border-primary-200",
  success: "bg-success-surface text-primary-900 border-success-border",
  warning: "bg-warning-surface text-yellow-900 border-warning-border",
  danger: "bg-danger-surface text-red-900 border-danger-border",
  info: "bg-info-surface text-sky-900 border-info-border",
  accent: "bg-yellow-200 text-neutral-900 border-yellow-400",
};

export function StatusBadge({
  variant = "neutral",
  children,
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-xs font-semibold tabular-nums",
        BADGE_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

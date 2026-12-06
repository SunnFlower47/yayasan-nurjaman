import React from "react";
import { cn } from "@/lib/class-names";

export interface SummaryCardProps {
  label: string;
  value: React.ReactNode;
  helperText?: string | undefined;
  icon?: React.ReactNode | undefined;
  accent?: "default" | "primary" | "warning";
  className?: string | undefined;
}

const ACCENT_BORDER: Record<NonNullable<SummaryCardProps["accent"]>, string> = {
  default: "border-border",
  primary: "border-primary-200",
  warning: "border-warning-border",
};

export function SummaryCard({
  label,
  value,
  helperText,
  icon,
  accent = "default",
  className,
}: SummaryCardProps) {
  return (
    <div
      className={cn("rounded-lg border bg-card p-5", ACCENT_BORDER[accent], className)}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        {icon && (
          <span className="text-primary" aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      <div className="mt-2.5 text-2xl font-bold tabular-nums text-foreground">
        {value}
      </div>
      {helperText && <p className="mt-1 text-xs text-muted-foreground">{helperText}</p>}
    </div>
  );
}

import React from "react";
import { AlertCircle, CheckCircle2, AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/class-names";

export interface AlertProps {
  variant?: "danger" | "warning" | "success" | "info";
  title?: string | undefined;
  children: React.ReactNode;
  className?: string | undefined;
}

const ALERT_STYLES: Record<NonNullable<AlertProps["variant"]>, string> = {
  danger: "bg-danger-surface text-red-900 border-danger-border",
  warning: "bg-warning-surface text-yellow-900 border-warning-border",
  success: "bg-success-surface text-primary-900 border-success-border",
  info: "bg-info-surface text-sky-900 border-info-border",
};

const ICON_MAP = {
  danger: AlertCircle,
  warning: AlertTriangle,
  success: CheckCircle2,
  info: Info,
};

const ICON_COLORS: Record<NonNullable<AlertProps["variant"]>, string> = {
  danger: "text-red-700",
  warning: "text-yellow-800",
  success: "text-primary-700",
  info: "text-sky-700",
};

export function Alert({ variant = "info", title, children, className }: AlertProps) {
  const Icon = ICON_MAP[variant];

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 rounded-md border p-3.5 text-sm",
        ALERT_STYLES[variant],
        className
      )}
    >
      <Icon
        className={cn("mt-0.5 h-4 w-4 shrink-0", ICON_COLORS[variant])}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="flex-1 space-y-0.5">
        {title && <p className="text-sm font-semibold">{title}</p>}
        <div className="text-xs leading-relaxed text-neutral-800">{children}</div>
      </div>
    </div>
  );
}

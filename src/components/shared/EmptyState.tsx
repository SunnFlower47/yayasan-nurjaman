import React from "react";
import Link from "next/link";
import { Inbox } from "lucide-react";
import { Button, getButtonClasses } from "./Button";
import { LottieAsset } from "./LottieAsset";

export interface EmptyStateProps {
  title: string;
  description?: string | undefined;
  icon?: React.ReactNode | undefined;
  animated?: boolean | undefined;
  actionLabel?: string | undefined;
  actionHref?: string | undefined;
  onAction?: (() => void) | undefined;
}

function EmptyVisual({
  animated,
  icon,
}: {
  animated?: boolean | undefined;
  icon?: React.ReactNode | undefined;
}) {
  const defaultIcon = <Inbox className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />;
  const resolvedIcon = icon ?? defaultIcon;

  if (animated) {
    return (
      <LottieAsset kind="no-data" className="mb-3 h-20 w-20" fallback={resolvedIcon} />
    );
  }

  return (
    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-muted-foreground">
      {resolvedIcon}
    </div>
  );
}

function EmptyAction({
  actionLabel,
  actionHref,
  onAction,
}: {
  actionLabel?: string | undefined;
  actionHref?: string | undefined;
  onAction?: (() => void) | undefined;
}) {
  if (!actionLabel) return null;
  if (actionHref) {
    return (
      <Link
        href={actionHref}
        className={getButtonClasses({ size: "sm", className: "mt-4" })}
      >
        {actionLabel}
      </Link>
    );
  }
  if (!onAction) return null;
  return (
    <Button type="button" size="sm" onClick={onAction} className="mt-4">
      {actionLabel}
    </Button>
  );
}

export function EmptyState(p: EmptyStateProps) {
  return (
    <div className="bg-neutral-50/70 flex flex-col items-center justify-center rounded-lg border border-dashed border-border px-6 py-10 text-center">
      <EmptyVisual animated={p.animated} icon={p.icon} />
      <h3 className="text-sm font-semibold text-foreground">{p.title}</h3>
      {p.description && (
        <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
          {p.description}
        </p>
      )}
      <EmptyAction
        actionLabel={p.actionLabel}
        actionHref={p.actionHref}
        onAction={p.onAction}
      />
    </div>
  );
}

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { StatusBadge, type BadgeVariant } from "./StatusBadge";

export interface StatusPageCardProps {
  statusCode: string;
  badgeLabel: string;
  badgeVariant?: BadgeVariant | undefined;
  title: string;
  description: string;
  primaryHref?: string | undefined;
  primaryLabel?: string | undefined;
  secondaryAction?: React.ReactNode | undefined;
  icon?: React.ReactNode | undefined;
}

export function StatusPageCard({
  statusCode,
  badgeLabel,
  badgeVariant = "danger",
  title,
  description,
  primaryHref = "/admin",
  primaryLabel = "Kembali ke Ringkasan",
  secondaryAction,
  icon,
}: StatusPageCardProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-center sm:p-8">
        <div className="mx-auto mb-4 flex items-center justify-center gap-3">
          <div className="relative h-12 w-12 shrink-0">
            <Image
              src="/brand/logo-yayasan-nurjaman.png"
              alt="Logo Yayasan Nurjaman"
              fill
              sizes="48px"
              className="object-contain"
            />
          </div>
          {icon && (
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-neutral-50 text-foreground">
              {icon}
            </div>
          )}
        </div>

        <StatusBadge variant={badgeVariant}>
          {statusCode} — {badgeLabel}
        </StatusBadge>

        <h1 className="mt-3 font-serif text-2xl font-bold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Link
            href={primaryHref}
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {primaryLabel}
          </Link>
          {secondaryAction}
        </div>
      </div>
    </main>
  );
}

import React from "react";
import { cn } from "@/lib/class-names";

export function Skeleton({ className }: { className?: string | undefined }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-md bg-neutral-200 motion-reduce:animate-none",
        className
      )}
    />
  );
}

export function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="space-y-3 rounded-lg border border-border bg-card p-5"
    >
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-7 w-1/2" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  );
}

export function SkeletonTable({
  columns = 5,
  rows = 5,
}: {
  columns?: number | undefined;
  rows?: number | undefined;
}) {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-lg border border-border bg-card"
    >
      <div className="border-b border-border bg-neutral-50 px-4 py-3">
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="divide-y divide-border p-4">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="grid grid-cols-3 gap-4 py-3 sm:grid-cols-5">
            {Array.from({ length: columns }).map((__, cIdx) => (
              <Skeleton key={cIdx} className="h-4 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

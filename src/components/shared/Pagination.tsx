import React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange?: ((page: number) => void) | undefined;
  basePath?: string | undefined;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  onPageChange,
  basePath,
}: PaginationProps) {
  const safeTotal = Math.max(1, totalPages);
  const hasPrev = currentPage > 1;
  const hasNext = currentPage < safeTotal;

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-border bg-neutral-50 px-4 py-3 sm:flex-row">
      <p className="text-xs tabular-nums text-muted-foreground">
        Halaman <span className="font-semibold text-foreground">{currentPage}</span> dari{" "}
        <span className="font-semibold text-foreground">{safeTotal}</span> (
        <span className="font-semibold text-foreground">{totalItems}</span> data)
      </p>
      <div className="flex items-center gap-2">
        {basePath ? (
          <>
            <Link
              href={hasPrev ? `${basePath}?page=${currentPage - 1}` : "#"}
              aria-disabled={!hasPrev || undefined}
              tabIndex={hasPrev ? 0 : -1}
              className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium ${
                hasPrev
                  ? "border-input bg-background text-foreground hover:bg-neutral-50"
                  : "pointer-events-none border-border bg-neutral-100 text-neutral-400"
              }`}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Sebelumnya
            </Link>
            <Link
              href={hasNext ? `${basePath}?page=${currentPage + 1}` : "#"}
              aria-disabled={!hasNext || undefined}
              tabIndex={hasNext ? 0 : -1}
              className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium ${
                hasNext
                  ? "border-input bg-background text-foreground hover:bg-neutral-50"
                  : "pointer-events-none border-border bg-neutral-100 text-neutral-400"
              }`}
            >
              Berikutnya <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasPrev}
              onClick={() => onPageChange?.(currentPage - 1)}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Sebelumnya
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasNext}
              onClick={() => onPageChange?.(currentPage + 1)}
            >
              Berikutnya <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

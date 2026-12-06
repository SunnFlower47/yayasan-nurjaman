"use client";

import React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/class-names";
import { Button } from "./Button";

export interface ColumnDef<T> {
  key: string;
  header: string;
  align?: "left" | "center" | "right" | undefined;
  sortable?: boolean | undefined;
  className?: string | undefined;
  render?: ((item: T, index: number) => React.ReactNode) | undefined;
}

export type TableDensity = "comfortable" | "dense";

export interface TableSortState {
  key: string;
  direction: "asc" | "desc";
}

export function getAlignClass(align?: "left" | "center" | "right"): string {
  if (align === "right") return "text-right tabular-nums";
  if (align === "center") return "text-center";
  return "text-left";
}

export function DataTableToolbar({
  toolbar,
  density,
  densityToggleable,
  onDensityChange,
}: {
  toolbar?: React.ReactNode | undefined;
  density: TableDensity;
  densityToggleable: boolean;
  onDensityChange: (next: TableDensity) => void;
}) {
  if (!toolbar && !densityToggleable) return null;

  return (
    <div className="bg-neutral-50/80 flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{toolbar}</div>
      {densityToggleable && (
        <div
          role="group"
          aria-label="Mode kepadatan tabel"
          className="inline-flex rounded-md border border-border bg-background p-0.5"
        >
          <Button
            type="button"
            size="sm"
            variant={density === "comfortable" ? "secondary" : "ghost"}
            className="h-7 px-2.5 text-xs"
            onClick={() => onDensityChange("comfortable")}
          >
            Nyaman
          </Button>
          <Button
            type="button"
            size="sm"
            variant={density === "dense" ? "secondary" : "ghost"}
            className="h-7 px-2.5 text-xs"
            onClick={() => onDensityChange("dense")}
          >
            Padat
          </Button>
        </div>
      )}
    </div>
  );
}

function SortIcon({ active, dir }: { active: boolean; dir?: "asc" | "desc" }) {
  if (!active)
    return <ArrowUpDown className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />;
  return dir === "asc" ? (
    <ArrowUp className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
  ) : (
    <ArrowDown className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
  );
}

export function DataTableHeader<T>({
  columns,
  hasActions,
  density,
  sortState,
  onSortChange,
}: {
  columns: ColumnDef<T>[];
  hasActions: boolean;
  density: TableDensity;
  sortState?: TableSortState | undefined;
  onSortChange?: ((key: string) => void) | undefined;
}) {
  const pad = density === "dense" ? "px-3 py-2" : "px-4 py-3";

  return (
    <thead className="border-b border-border bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
      <tr>
        {columns.map((col) => {
          const isSorted = sortState?.key === col.key;
          const ariaSort = col.sortable
            ? isSorted
              ? sortState.direction === "asc"
                ? "ascending"
                : "descending"
              : "none"
            : undefined;
          return (
            <th
              key={col.key}
              scope="col"
              aria-sort={ariaSort}
              className={cn(
                "whitespace-nowrap",
                pad,
                getAlignClass(col.align),
                col.className
              )}
            >
              {col.sortable && onSortChange ? (
                <button
                  type="button"
                  onClick={() => onSortChange(col.key)}
                  className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{col.header}</span>
                  <SortIcon
                    active={isSorted}
                    {...(isSorted ? { dir: sortState.direction } : {})}
                  />
                </button>
              ) : (
                col.header
              )}
            </th>
          );
        })}
        {hasActions && (
          <th scope="col" className={cn("whitespace-nowrap text-right", pad)}>
            Aksi
          </th>
        )}
      </tr>
    </thead>
  );
}

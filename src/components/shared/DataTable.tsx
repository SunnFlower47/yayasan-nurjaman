"use client";

import React, { useState } from "react";
import { cn } from "@/lib/class-names";
import { Alert } from "./Alert";
import { EmptyState } from "./EmptyState";
import { Pagination, type PaginationProps } from "./Pagination";
import {
  DataTableHeader,
  DataTableToolbar,
  getAlignClass,
  type ColumnDef,
  type TableDensity,
  type TableSortState,
} from "./DataTableParts";

export type { ColumnDef, PaginationProps, TableDensity, TableSortState };

export interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  keyExtractor?: ((item: T, index: number) => string) | undefined;
  loading?: boolean | undefined;
  error?: string | null | undefined;
  emptyTitle?: string | undefined;
  emptyMessage?: string | undefined;
  emptyActionLabel?: string | undefined;
  onEmptyAction?: (() => void) | undefined;
  density?: TableDensity | undefined;
  densityToggleable?: boolean | undefined;
  onDensityChange?: ((next: TableDensity) => void) | undefined;
  toolbar?: React.ReactNode | undefined;
  sortState?: TableSortState | undefined;
  onSortChange?: ((key: string) => void) | undefined;
  rowActions?: ((item: T, index: number) => React.ReactNode) | undefined;
  pagination?: PaginationProps | undefined;
}

function DataTableSkeletonRows<T>(p: {
  columns: ColumnDef<T>[];
  hasActions: boolean;
  cellPad: string;
}) {
  return (
    <tbody className="divide-y divide-border bg-card">
      {Array.from({ length: 4 }).map((_, idx) => (
        <tr key={idx} className="animate-pulse motion-reduce:animate-none">
          {p.columns.map((col) => (
            <td key={col.key} className={p.cellPad}>
              <div className="h-4 w-3/4 rounded bg-neutral-200" />
            </td>
          ))}
          {p.hasActions && (
            <td className={p.cellPad}>
              <div className="ml-auto h-4 w-12 rounded bg-neutral-200" />
            </td>
          )}
        </tr>
      ))}
    </tbody>
  );
}

function renderCellContent<T>(
  item: T,
  col: ColumnDef<T>,
  rowIndex: number
): React.ReactNode {
  if (col.render) return col.render(item, rowIndex);
  const rawVal = (item as Record<string, unknown>)[col.key];
  return (rawVal as React.ReactNode) ?? "-";
}

function DataTableRows<T>(p: {
  columns: ColumnDef<T>[];
  data: T[];
  keyExtractor?: ((item: T, index: number) => string) | undefined;
  rowActions?: ((item: T, index: number) => React.ReactNode) | undefined;
  cellPad: string;
}) {
  return (
    <tbody className="divide-y divide-border bg-card">
      {p.data.map((item, rowIndex) => {
        const rowKey = p.keyExtractor ? p.keyExtractor(item, rowIndex) : String(rowIndex);
        return (
          <tr key={rowKey} className="hover:bg-neutral-50/80 transition-colors">
            {p.columns.map((col) => (
              <td
                key={col.key}
                className={cn(p.cellPad, getAlignClass(col.align), col.className)}
              >
                {renderCellContent(item, col, rowIndex)}
              </td>
            ))}
            {p.rowActions && (
              <td className={cn(p.cellPad, "whitespace-nowrap text-right")}>
                {p.rowActions(item, rowIndex)}
              </td>
            )}
          </tr>
        );
      })}
    </tbody>
  );
}

function DataTableBodyContent<T>(p: {
  props: DataTableProps<T>;
  density: TableDensity;
  cellPad: string;
}) {
  const { props, density, cellPad } = p;
  if (!props.loading && props.data.length === 0) {
    return (
      <div className="p-4">
        <EmptyState
          title={props.emptyTitle ?? "Belum ada data"}
          description={
            props.emptyMessage ?? "Tidak ada catatan yang sesuai kriteria saat ini."
          }
          actionLabel={props.emptyActionLabel}
          onAction={props.onEmptyAction}
        />
      </div>
    );
  }
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-left text-foreground">
        <DataTableHeader
          columns={props.columns}
          hasActions={Boolean(props.rowActions)}
          density={density}
          sortState={props.sortState}
          onSortChange={props.onSortChange}
        />
        {props.loading ? (
          <DataTableSkeletonRows
            columns={props.columns}
            hasActions={Boolean(props.rowActions)}
            cellPad={cellPad}
          />
        ) : (
          <DataTableRows
            columns={props.columns}
            data={props.data}
            keyExtractor={props.keyExtractor}
            rowActions={props.rowActions}
            cellPad={cellPad}
          />
        )}
      </table>
    </div>
  );
}

export function DataTable<T>(props: DataTableProps<T>) {
  const [internalDensity, setInternalDensity] = useState<TableDensity>("comfortable");
  const density = props.density ?? internalDensity;
  const setDensity = props.onDensityChange ?? setInternalDensity;
  const cellPad = density === "dense" ? "px-3 py-2 text-xs" : "px-4 py-3 text-sm";

  if (props.error) {
    return (
      <Alert variant="danger" title="Gagal memuat tabel data">
        {props.error}
      </Alert>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <DataTableToolbar
        toolbar={props.toolbar}
        density={density}
        densityToggleable={props.densityToggleable === true}
        onDensityChange={setDensity}
      />
      <DataTableBodyContent props={props} density={density} cellPad={cellPad} />
      {props.pagination && props.pagination.totalItems > 0 && (
        <Pagination {...props.pagination} />
      )}
    </div>
  );
}

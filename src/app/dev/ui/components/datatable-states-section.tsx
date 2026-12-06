"use client";

import React, { useMemo, useState } from "react";
import {
  Button,
  DataTable,
  DropdownMenu,
  EmptyState,
  Input,
  Pagination,
  StatusBadge,
  type ColumnDef,
  type TableSortState,
} from "@/components/shared";
import { MoreHorizontal } from "lucide-react";

interface SampleRow {
  id: string;
  code: string;
  title: string;
  amount: string;
  status: "Aktif" | "Tertunda";
}

const SAMPLE_ROWS: SampleRow[] = [
  {
    id: "1",
    code: "TRX-2026-0001",
    title: "Donasi Operasional Pendidikan",
    amount: "Rp 2.500.000",
    status: "Aktif",
  },
  {
    id: "2",
    code: "TRX-2026-0002",
    title: "Penyaluran Bantuan Yatim",
    amount: "Rp 1.750.000",
    status: "Tertunda",
  },
  {
    id: "3",
    code: "TRX-2026-0003",
    title: "Iuran Pengurus Bulan Ini",
    amount: "Rp 850.000",
    status: "Aktif",
  },
];

const COLUMNS: ColumnDef<SampleRow>[] = [
  {
    key: "code",
    header: "Kode",
    sortable: true,
    render: (r) => <span className="font-mono text-xs tabular-nums">{r.code}</span>,
  },
  { key: "title", header: "Uraian Transaksi", sortable: true },
  { key: "amount", header: "Nominal", align: "right", sortable: true },
  {
    key: "status",
    header: "Status",
    render: (r) => (
      <StatusBadge variant={r.status === "Aktif" ? "success" : "warning"}>
        {r.status}
      </StatusBadge>
    ),
  },
];

export function DataTableStatesSection() {
  const [query, setQuery] = useState("");
  const [sortState, setSortState] = useState<TableSortState>({
    key: "code",
    direction: "asc",
  });
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = SAMPLE_ROWS.filter(
      (r) => !q || r.title.toLowerCase().includes(q) || r.code.toLowerCase().includes(q)
    );
    return [...list].sort((a, b) => {
      const av = String(a[sortState.key as keyof SampleRow]);
      const bv = String(b[sortState.key as keyof SampleRow]);
      return sortState.direction === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
    });
  }, [query, sortState]);

  function toggleSort(key: string) {
    setSortState((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { key, direction: "asc" }
    );
  }

  return (
    <section
      aria-labelledby="sec-datatable"
      className="mx-auto max-w-6xl space-y-6 px-4 pb-12 sm:px-6"
    >
      <div className="space-y-6 rounded-lg border border-border bg-card p-6">
        <h2 id="sec-datatable" className="font-serif text-lg font-bold text-foreground">
          4. DataTable (Kepadatan Ganda, Sort, Filter, Paginasi, Loading, Kosong &amp;
          Error)
        </h2>

        <DataTable
          columns={COLUMNS}
          data={filtered}
          keyExtractor={(r) => r.id}
          densityToggleable
          sortState={sortState}
          onSortChange={toggleSort}
          toolbar={
            <div className="w-full max-w-xs">
              <Input
                aria-label="Filter baris tabel galeri"
                placeholder="Cari transaksi contoh..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          }
          rowActions={(row) => (
            <DropdownMenu
              trigger={
                <Button variant="ghost" size="sm" aria-label={`Aksi untuk ${row.title}`}>
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              }
              items={[
                { id: "lihat", label: "Lihat Rincian", onSelect: () => undefined },
                {
                  id: "void",
                  label: "Batalkan (Void)",
                  variant: "danger",
                  onSelect: () => undefined,
                },
              ]}
            />
          )}
          pagination={{
            currentPage: page,
            totalPages: 2,
            totalItems: 6,
            pageSize: 3,
            onPageChange: setPage,
          }}
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              State Memuat (Loading)
            </p>
            <DataTable columns={COLUMNS.slice(0, 3)} data={[]} loading />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              State Error &amp; Kosong dengan Aksi
            </p>
            <DataTable
              columns={COLUMNS.slice(0, 3)}
              data={[]}
              error="Koneksi ke server data terputus (contoh state error)."
            />
            <DataTable
              columns={COLUMNS.slice(0, 3)}
              data={[]}
              emptyTitle="Belum ada catatan transaksi"
              emptyMessage="Silakan tambahkan transaksi baru untuk memulai pencatatan."
              emptyActionLabel="Tambah Catatan"
              onEmptyAction={() => setQuery("")}
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            EmptyState &amp; Pagination Mandiri
          </p>
          <EmptyState
            title="Direktori kosong"
            description="Belum ada anggota dengan filter aktif."
            actionLabel="Reset Filter"
            onAction={() => setQuery("")}
          />
          <div className="overflow-hidden rounded-lg border border-border">
            <Pagination
              currentPage={1}
              totalPages={4}
              totalItems={60}
              pageSize={15}
              onPageChange={setPage}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

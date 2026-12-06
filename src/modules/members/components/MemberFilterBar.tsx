"use client";

import React from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Select } from "@/components/shared/Select";
import type { MemberPositionItem } from "../types";

interface MemberFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  filters: { search: string; status: string; positionId: string; ktaStatus: string };
  positions: MemberPositionItem[];
  onPushQuery: (
    next: Partial<{
      search: string;
      status: string;
      positionId: string;
      ktaStatus: string;
      page: number;
    }>
  ) => void;
}

export function MemberFilterBar({
  search,
  onSearchChange,
  filters,
  positions,
  onPushQuery,
}: MemberFilterBarProps) {
  const positionOptions = [
    { value: "ALL", label: "Semua Jabatan" },
    ...positions.map((p) => ({ value: p.id, label: p.name })),
  ];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onPushQuery({ page: 1 });
      }}
      className="grid grid-cols-1 items-end gap-3 md:grid-cols-12"
    >
      <div className="relative md:col-span-4">
        <Search
          className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Cari nama atau nomor anggota"
          placeholder="Cari nama atau nomor (misal: ANG-00001)..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-neutral-500 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="md:col-span-2">
        <Select
          ariaLabel="Filter status anggota"
          value={filters.status}
          onValueChange={(val) => onPushQuery({ status: val, page: 1 })}
          options={[
            { value: "ALL", label: "Semua Status" },
            { value: "ACTIVE", label: "Aktif" },
            { value: "INACTIVE", label: "Nonaktif" },
            { value: "RESIGNED", label: "Mengundurkan Diri" },
          ]}
        />
      </div>

      <div className="md:col-span-3">
        <Select
          ariaLabel="Filter jabatan"
          value={filters.positionId}
          onValueChange={(val) => onPushQuery({ positionId: val, page: 1 })}
          options={positionOptions}
        />
      </div>

      <div className="md:col-span-2">
        <Select
          ariaLabel="Filter status KTA"
          value={filters.ktaStatus}
          onValueChange={(val) => onPushQuery({ ktaStatus: val, page: 1 })}
          options={[
            { value: "ALL", label: "Semua KTA" },
            { value: "NOT_ISSUED", label: "Belum Dibuat" },
            { value: "ISSUED", label: "Sudah Terbit" },
          ]}
        />
      </div>

      <div className="md:col-span-1">
        <Button type="submit" variant="secondary" className="w-full">
          Terapkan
        </Button>
      </div>
    </form>
  );
}

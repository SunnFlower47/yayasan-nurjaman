"use client";

import React from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/shared/Button";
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
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onPushQuery({ page: 1 });
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <div className="relative min-w-[200px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
        <input
          type="search"
          aria-label="Cari nama atau nomor anggota"
          placeholder="Cari nama atau nomor (misal: ANG-00001)..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full rounded-md border border-stone-300 py-2 pl-9 pr-3 text-sm"
        />
      </div>
      <select
        aria-label="Filter status anggota"
        value={filters.status}
        onChange={(e) => onPushQuery({ status: e.target.value, page: 1 })}
        className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700"
      >
        <option value="ALL">Semua Status</option>
        <option value="ACTIVE">Aktif</option>
        <option value="INACTIVE">Nonaktif</option>
        <option value="RESIGNED">Mengundurkan Diri</option>
      </select>
      <select
        aria-label="Filter jabatan"
        value={filters.positionId}
        onChange={(e) => onPushQuery({ positionId: e.target.value, page: 1 })}
        className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700"
      >
        <option value="ALL">Semua Jabatan</option>
        {positions.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter status KTA"
        value={filters.ktaStatus}
        onChange={(e) => onPushQuery({ ktaStatus: e.target.value, page: 1 })}
        className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700"
      >
        <option value="ALL">Semua KTA</option>
        <option value="NOT_ISSUED">Belum Dibuat</option>
        <option value="ISSUED">Sudah Terbit</option>
      </select>
      <Button type="submit" variant="secondary">
        Terapkan
      </Button>
    </form>
  );
}

"use client";

import React from "react";
import { Eye } from "lucide-react";
import { Button } from "@/components/shared/Button";

interface MemberNikBoxProps {
  hasNik: boolean;
  maskedNik: string | null;
  revealedNik: string | null;
  newNik: string;
  clearNik: boolean;
  canUpdate: boolean;
  canViewNik: boolean;
  onReveal: () => void;
  onNewNikChange: (val: string) => void;
  onClearNikChange: (checked: boolean) => void;
}

export function MemberNikBox({
  hasNik,
  maskedNik,
  revealedNik,
  newNik,
  clearNik,
  canUpdate,
  canViewNik,
  onReveal,
  onNewNikChange,
  onClearNikChange,
}: MemberNikBoxProps) {
  const displayed = revealedNik ?? maskedNik ?? "Belum diisi";

  return (
    <div className="space-y-3 rounded-lg border border-stone-200 bg-stone-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            NIK (Terenkripsi AES-256-GCM)
          </p>
          <p
            data-testid="member-nik-display"
            className="font-mono text-sm font-semibold text-stone-900"
          >
            {displayed}
          </p>
        </div>
        {canViewNik && hasNik && !revealedNik && (
          <Button type="button" variant="outline" size="sm" onClick={onReveal}>
            <Eye className="h-4 w-4" /> Lihat NIK Penuh
          </Button>
        )}
      </div>
      {canUpdate && (
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            inputMode="numeric"
            maxLength={16}
            disabled={clearNik}
            placeholder="Isi 16 digit baru jika ingin mengganti NIK..."
            value={newNik}
            onChange={(e) => onNewNikChange(e.target.value)}
            className="min-w-[240px] flex-1 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm disabled:bg-stone-100"
          />
          {hasNik && (
            <label className="flex items-center gap-1.5 text-xs text-stone-700">
              <input
                type="checkbox"
                checked={clearNik}
                onChange={(e) => onClearNikChange(e.target.checked)}
              />
              Kosongkan NIK
            </label>
          )}
        </div>
      )}
    </div>
  );
}

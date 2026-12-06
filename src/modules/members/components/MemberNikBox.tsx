"use client";

import React from "react";
import { Eye } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Checkbox } from "@/components/shared/Checkbox";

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
    <div className="bg-neutral-50/70 space-y-3 rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            NIK (Terenkripsi AES-256-GCM)
          </p>
          <p
            data-testid="member-nik-display"
            className="font-mono text-sm font-semibold tabular-nums text-foreground"
          >
            {displayed}
          </p>
        </div>
        {canViewNik && hasNik && !revealedNik && (
          <Button type="button" variant="outline" size="sm" onClick={onReveal}>
            <Eye className="h-4 w-4" aria-hidden="true" />
            Lihat NIK Penuh
          </Button>
        )}
      </div>
      {canUpdate && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[240px] flex-1">
            <Input
              aria-label="NIK 16 digit baru"
              inputMode="numeric"
              maxLength={16}
              disabled={clearNik}
              placeholder="Isi 16 digit baru jika ingin mengganti NIK..."
              value={newNik}
              onChange={(e) => onNewNikChange(e.target.value)}
            />
          </div>
          {hasNik && (
            <Checkbox
              label="Kosongkan NIK"
              checked={clearNik}
              onCheckedChange={onClearNikChange}
            />
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { Input } from "@/components/shared/Input";
import { Button } from "@/components/shared/Button";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { MissionItemInput } from "../schemas/mission.schema";

interface Props {
  missions: MissionItemInput[];
  onChange: (missions: MissionItemInput[]) => void;
  disabled: boolean;
}

export function ProfileMissionsTab({ missions, onChange, disabled }: Props) {
  const [newText, setNewText] = useState("");

  const handleAdd = () => {
    if (!newText.trim()) return;
    const nextOrder =
      missions.length > 0 ? Math.max(...missions.map((m) => m.sortOrder)) + 1 : 1;
    onChange([
      ...missions,
      { text: newText.trim(), sortOrder: nextOrder, isActive: true },
    ]);
    setNewText("");
  };

  const handleRemove = (idx: number) => {
    onChange(missions.filter((_, i) => i !== idx));
  };

  const handleMove = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= missions.length) return;
    const next = [...missions];
    const current = next[idx];
    const target = next[targetIdx];
    if (!current || !target) return;
    next[idx] = target;
    next[targetIdx] = current;
    next.forEach((item, i) => {
      item.sortOrder = i + 1;
    });
    onChange(next);
  };

  const handleToggle = (idx: number) => {
    const item = missions[idx];
    if (!item) return;
    const next = [...missions];
    next[idx] = { ...item, isActive: !item.isActive };
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Input
            label="Butir Misi Baru"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Tulis butir pernyataan misi baru yayasan..."
            disabled={disabled}
          />
        </div>
        <Button
          type="button"
          onClick={handleAdd}
          disabled={disabled || !newText.trim()}
          className="shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Misi</span>
        </Button>
      </div>

      {missions.length === 0 ? (
        <EmptyState
          title="Belum Ada Butir Misi"
          description="Tambahkan pernyataan misi lembaga yang akan tampil di profil publik."
        />
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {missions.map((m, idx) => (
            <div
              key={m.id || idx}
              className="flex flex-wrap items-center justify-between gap-3 p-3.5"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold tabular-nums text-primary-800">
                  {idx + 1}
                </span>
                <span
                  className={`text-sm ${m.isActive ? "text-foreground" : "text-muted-foreground line-through"}`}
                >
                  {m.text}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <StatusBadge variant={m.isActive ? "success" : "neutral"}>
                  {m.isActive ? "Aktif" : "Nonaktif"}
                </StatusBadge>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => handleToggle(idx)}
                  disabled={disabled}
                >
                  {m.isActive ? "Nonaktifkan" : "Aktifkan"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => handleMove(idx, -1)}
                  disabled={disabled || idx === 0}
                  aria-label="Naikkan urutan"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => handleMove(idx, 1)}
                  disabled={disabled || idx === missions.length - 1}
                  aria-label="Turunkan urutan"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => handleRemove(idx)}
                  disabled={disabled}
                  aria-label="Hapus misi"
                  className="text-red-700 hover:bg-red-50 hover:text-red-800"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

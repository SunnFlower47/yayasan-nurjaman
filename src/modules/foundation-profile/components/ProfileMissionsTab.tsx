"use client";

import { useState } from "react";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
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
      <div className="flex gap-2">
        <input
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Tulis butir pernyataan misi baru yayasan..."
          disabled={disabled}
          className="shadow-xs focus:outline-hidden flex-1 rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={disabled || !newText.trim()}
          className="shadow-xs inline-flex items-center gap-1.5 rounded-md bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Misi</span>
        </button>
      </div>

      <div className="divide-y divide-stone-200 rounded-md border border-stone-200 bg-white">
        {missions.length === 0 ? (
          <div className="p-4 text-center text-xs text-stone-500">
            Belum ada butir misi yang ditambahkan.
          </div>
        ) : (
          missions.map((m, idx) => (
            <div
              key={m.id || idx}
              className="flex items-center justify-between gap-3 p-3"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                  {idx + 1}
                </span>
                <span
                  className={`text-sm ${m.isActive ? "text-stone-900" : "text-stone-400 line-through"}`}
                >
                  {m.text}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleToggle(idx)}
                  disabled={disabled}
                  className="rounded-sm px-2 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100"
                >
                  {m.isActive ? "Nonaktifkan" : "Aktifkan"}
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(idx, -1)}
                  disabled={disabled || idx === 0}
                  className="rounded-sm p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30"
                  title="Naikkan urutan"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(idx, 1)}
                  disabled={disabled || idx === missions.length - 1}
                  className="rounded-sm p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30"
                  title="Turunkan urutan"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  disabled={disabled}
                  className="rounded-sm p-1 text-red-600 hover:bg-red-50"
                  title="Hapus misi"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

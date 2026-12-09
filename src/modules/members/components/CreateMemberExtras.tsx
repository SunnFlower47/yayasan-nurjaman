"use client";

import React from "react";
import { Input } from "@/components/shared/Input";
import type { MemberPositionItem } from "../types";

export function CreateMemberExtras(p: {
  positions: MemberPositionItem[];
  positionId: string;
  decreeRef: string;
  ktaNo: string;
  onPositionId: (v: string) => void;
  onDecreeRef: (v: string) => void;
  onKtaNo: (v: string) => void;
}) {
  return (
    <div className="space-y-3 border-t border-stone-100 pt-3">
      <div>
        <label
          htmlFor="create-member-position"
          className="mb-1 block text-sm font-medium text-stone-700"
        >
          Jabatan Awal (Opsional)
        </label>
        <select
          id="create-member-position"
          name="positionId"
          value={p.positionId}
          onChange={(e) => p.onPositionId(e.target.value)}
          className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-800"
        >
          <option value="">-- Tanpa Jabatan Awal --</option>
          {p.positions.map((pos) => (
            <option key={pos.id} value={pos.id}>
              {pos.name} ({pos.category})
            </option>
          ))}
        </select>
      </div>

      {p.positionId && (
        <Input
          label="Nomor SK Jabatan (Opsional)"
          name="decreeRef"
          maxLength={120}
          placeholder="Misal: SK-PENGURUS/2026/01"
          value={p.decreeRef}
          onChange={(e) => p.onDecreeRef(e.target.value)}
        />
      )}

      <div>
        <Input
          label="Nomor KTA (Opsional)"
          name="ktaNo"
          maxLength={40}
          placeholder="Kosongkan jika KTA belum terbit"
          value={p.ktaNo}
          onChange={(e) => p.onKtaNo(e.target.value)}
        />
        <p className="mt-1 text-xs text-stone-500">
          Jika diisi, KTA langsung berstatus Sudah Terbit. Jika dikosongkan, nomor akan
          dibuat otomatis sesuai format Pengaturan saat KTA diterbitkan.
        </p>
      </div>
    </div>
  );
}

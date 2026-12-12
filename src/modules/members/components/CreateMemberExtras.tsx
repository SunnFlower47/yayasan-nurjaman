"use client";

import React from "react";
import { Input } from "@/components/shared/Input";
import { Select } from "@/components/shared/Select";
import type { MemberPositionItem } from "../types";

export interface CreateMemberFormState {
  fullName: string;
  gender: string;
  birthPlace: string;
  birthDate: string;
  nik: string;
  phone: string;
  email: string;
  address: string;
  joinedOn: string;
  positionId: string;
  decreeRef: string;
  ktaNo: string;
  notes: string;
}

export function createInitialMemberForm(): CreateMemberFormState {
  return {
    fullName: "",
    gender: "NONE",
    birthPlace: "",
    birthDate: "",
    nik: "",
    phone: "",
    email: "",
    address: "",
    joinedOn: new Date().toISOString().slice(0, 10),
    positionId: "",
    decreeRef: "",
    ktaNo: "",
    notes: "",
  };
}

function trimOpt(v: string): string | undefined {
  const t = v.trim();
  return t.length > 0 ? t : undefined;
}

export function buildMemberCreatePayload(f: CreateMemberFormState) {
  const posId = f.positionId.trim() || null;
  const gender: "L" | "P" | null = f.gender === "L" || f.gender === "P" ? f.gender : null;
  return {
    fullName: f.fullName,
    gender,
    birthPlace: trimOpt(f.birthPlace),
    birthDate: trimOpt(f.birthDate),
    nik: trimOpt(f.nik),
    phone: trimOpt(f.phone),
    email: trimOpt(f.email),
    address: trimOpt(f.address),
    joinedOn: f.joinedOn,
    positionId: posId,
    decreeRef: posId ? trimOpt(f.decreeRef) : undefined,
    ktaNo: trimOpt(f.ktaNo) ?? null,
    notes: trimOpt(f.notes),
    showPublic: false,
  };
}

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
    <div className="space-y-4 border-t border-border pt-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          label="Jabatan Awal (Opsional)"
          name="positionId"
          value={p.positionId}
          onValueChange={p.onPositionId}
          options={[
            { value: "", label: "-- Tanpa Jabatan Awal --" },
            ...p.positions.map((pos) => ({
              value: pos.id,
              label: `${pos.name} (${pos.category})`,
            })),
          ]}
        />
        <Input
          label="Nomor KTA (Opsional)"
          name="ktaNo"
          maxLength={40}
          placeholder="Kosongkan jika belum terbit"
          helperText="Jika diisi, KTA langsung berstatus Sudah Terbit; jika kosong, dibuat otomatis saat terbit."
          value={p.ktaNo}
          onChange={(e) => p.onKtaNo(e.target.value)}
        />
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
    </div>
  );
}

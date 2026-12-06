"use client";

import { Input } from "@/components/shared/Input";
import { Textarea } from "@/components/shared/Textarea";
import type { UpdateFoundationProfileInput } from "../schemas/profile.schema";

interface Props {
  formData: UpdateFoundationProfileInput;
  onChange: (field: keyof UpdateFoundationProfileInput, value: string | null) => void;
  disabled: boolean;
}

export function ProfileIdentityTab({ formData, onChange, disabled }: Props) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Input
          id="name"
          name="name"
          label="Nama Resmi Yayasan"
          required
          value={formData.name}
          onChange={(e) => onChange("name", e.target.value)}
          disabled={disabled}
        />
        <Input
          id="shortName"
          name="shortName"
          label="Nama Singkat / Panggilan"
          value={formData.shortName ?? ""}
          onChange={(e) => onChange("shortName", e.target.value || null)}
          disabled={disabled}
        />
      </div>

      <Input
        id="tagline"
        name="tagline"
        label="Semboyan / Tagline Lembaga"
        value={formData.tagline ?? ""}
        onChange={(e) => onChange("tagline", e.target.value || null)}
        disabled={disabled}
        placeholder="Contoh: Mengabdi untuk Umat dan Kemaslahatan Bersama"
      />

      <Textarea
        id="description"
        name="description"
        label="Deskripsi Ringkas Yayasan"
        rows={3}
        required
        value={formData.description}
        onChange={(e) => onChange("description", e.target.value)}
        disabled={disabled}
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Textarea
          id="vision"
          name="vision"
          label="Pernyataan Visi Lembaga"
          rows={4}
          value={formData.vision ?? ""}
          onChange={(e) => onChange("vision", e.target.value || null)}
          disabled={disabled}
          placeholder="Rumusan visi jangka panjang yayasan..."
        />
        <Textarea
          id="history"
          name="history"
          label="Sejarah Pendirian & Latar Belakang"
          rows={4}
          value={formData.history ?? ""}
          onChange={(e) => onChange("history", e.target.value || null)}
          disabled={disabled}
          placeholder="Ringkasan sejarah dan tonggak pendirian yayasan..."
        />
      </div>
    </div>
  );
}

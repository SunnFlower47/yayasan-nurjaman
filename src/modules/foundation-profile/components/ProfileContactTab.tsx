"use client";

import { Input } from "@/components/shared/Input";
import { Textarea } from "@/components/shared/Textarea";
import type { UpdateFoundationProfileInput } from "../schemas/profile.schema";

interface Props {
  formData: UpdateFoundationProfileInput;
  onChange: (field: keyof UpdateFoundationProfileInput, value: string | null) => void;
  disabled: boolean;
}

export function ProfileContactTab({ formData, onChange, disabled }: Props) {
  return (
    <div className="space-y-5">
      <Textarea
        id="address"
        name="address"
        label="Alamat Sekretariat Lengkap"
        rows={3}
        required
        value={formData.address}
        onChange={(e) => onChange("address", e.target.value)}
        disabled={disabled}
        placeholder="Nama jalan, nomor, RT/RW, Dusun/Kp., Desa, Kecamatan, Kabupaten, Kode Pos..."
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Input
          id="phone"
          name="phone"
          label="Nomor Telepon / WhatsApp Resmi"
          value={formData.phone ?? ""}
          onChange={(e) => onChange("phone", e.target.value || null)}
          disabled={disabled}
          placeholder="Contoh: 0812-3456-7890 / 0264-123456"
        />
        <Input
          id="email"
          name="email"
          type="email"
          label="Alamat Email Resmi Yayasan"
          value={formData.email ?? ""}
          onChange={(e) => onChange("email", e.target.value || null)}
          disabled={disabled}
          placeholder="info@yayasan-nurjaman.org"
        />
      </div>

      <Input
        id="mapUrl"
        name="mapUrl"
        type="url"
        label="Tautan Google Maps Lokasi"
        value={formData.mapUrl ?? ""}
        onChange={(e) => onChange("mapUrl", e.target.value || null)}
        disabled={disabled}
        placeholder="https://maps.google.com/?q=..."
      />
    </div>
  );
}

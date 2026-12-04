"use client";

import type { UpdateFoundationProfileInput } from "../schemas/profile.schema";

interface Props {
  formData: UpdateFoundationProfileInput;
  onChange: (field: keyof UpdateFoundationProfileInput, value: string | null) => void;
  disabled: boolean;
}

export function ProfileContactTab({ formData, onChange, disabled }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <label
          htmlFor="address"
          className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
        >
          Alamat Sekretariat Lengkap <span className="text-red-500">*</span>
        </label>
        <textarea
          id="address"
          name="address"
          rows={3}
          required
          value={formData.address}
          onChange={(e) => onChange("address", e.target.value)}
          disabled={disabled}
          placeholder="Nama jalan, nomor, RT/RW, Dusun/Kp., Desa, Kecamatan, Kabupaten, Kode Pos..."
          className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="phone"
            className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
          >
            Nomor Telepon / WhatsApp Resmi
          </label>
          <input
            id="phone"
            name="phone"
            type="text"
            value={formData.phone ?? ""}
            onChange={(e) => onChange("phone", e.target.value || null)}
            disabled={disabled}
            placeholder="Contoh: 0812-3456-7890 / 0264-123456"
            className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
          />
        </div>

        <div>
          <label
            htmlFor="email"
            className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
          >
            Alamat Email Resmi Yayasan
          </label>
          <input
            id="email"
            name="email"
            type="email"
            value={formData.email ?? ""}
            onChange={(e) => onChange("email", e.target.value || null)}
            disabled={disabled}
            placeholder="info@yayasan-nurjaman.org"
            className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="mapUrl"
          className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
        >
          Tautan Google Maps Lokasi
        </label>
        <input
          id="mapUrl"
          name="mapUrl"
          type="url"
          value={formData.mapUrl ?? ""}
          onChange={(e) => onChange("mapUrl", e.target.value || null)}
          disabled={disabled}
          placeholder="https://maps.google.com/?q=..."
          className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
        />
      </div>
    </div>
  );
}

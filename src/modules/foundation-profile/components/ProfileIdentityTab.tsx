"use client";

import type { UpdateFoundationProfileInput } from "../schemas/profile.schema";

interface Props {
  formData: UpdateFoundationProfileInput;
  onChange: (field: keyof UpdateFoundationProfileInput, value: string | null) => void;
  disabled: boolean;
}

export function ProfileIdentityTab({ formData, onChange, disabled }: Props) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="name"
            className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
          >
            Nama Resmi Yayasan <span className="text-red-500">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            value={formData.name}
            onChange={(e) => onChange("name", e.target.value)}
            disabled={disabled}
            className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
          />
        </div>

        <div>
          <label
            htmlFor="shortName"
            className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
          >
            Nama Singkat / Panggilan
          </label>
          <input
            id="shortName"
            name="shortName"
            type="text"
            value={formData.shortName ?? ""}
            onChange={(e) => onChange("shortName", e.target.value || null)}
            disabled={disabled}
            className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="tagline"
          className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
        >
          Semboyan / Tagline Lembaga
        </label>
        <input
          id="tagline"
          name="tagline"
          type="text"
          value={formData.tagline ?? ""}
          onChange={(e) => onChange("tagline", e.target.value || null)}
          disabled={disabled}
          placeholder="Contoh: Mengabdi untuk Umat dan Kemaslahatan Bersama"
          className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
        />
      </div>

      <div>
        <label
          htmlFor="description"
          className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
        >
          Deskripsi Ringkas Yayasan <span className="text-red-500">*</span>
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          required
          value={formData.description}
          onChange={(e) => onChange("description", e.target.value)}
          disabled={disabled}
          className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="vision"
            className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
          >
            Pernyataan Visi Lembaga
          </label>
          <textarea
            id="vision"
            name="vision"
            rows={4}
            value={formData.vision ?? ""}
            onChange={(e) => onChange("vision", e.target.value || null)}
            disabled={disabled}
            placeholder="Rumusan visi jangka panjang yayasan..."
            className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
          />
        </div>

        <div>
          <label
            htmlFor="history"
            className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
          >
            Sejarah Pendirian & Latar Belakang
          </label>
          <textarea
            id="history"
            name="history"
            rows={4}
            value={formData.history ?? ""}
            onChange={(e) => onChange("history", e.target.value || null)}
            disabled={disabled}
            placeholder="Ringkasan sejarah dan tonggak pendirian yayasan..."
            className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
          />
        </div>
      </div>
    </div>
  );
}

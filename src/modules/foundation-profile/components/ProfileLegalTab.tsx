"use client";

import type { UpdateFoundationProfileInput } from "../schemas/profile.schema";

interface Props {
  formData: UpdateFoundationProfileInput;
  onChange: (field: keyof UpdateFoundationProfileInput, value: string | null) => void;
  disabled: boolean;
}

export function ProfileLegalTab({ formData, onChange, disabled }: Props) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="deedNo"
            className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
          >
            Nomor Akta Notaris Pendirian
          </label>
          <input
            id="deedNo"
            name="deedNo"
            type="text"
            value={formData.deedNo ?? ""}
            onChange={(e) => onChange("deedNo", e.target.value || null)}
            disabled={disabled}
            placeholder="Contoh: No. 12 Tanggal 15 Mei 2020"
            className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
          />
        </div>

        <div>
          <label
            htmlFor="deedDate"
            className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
          >
            Tanggal Akta Notaris
          </label>
          <input
            id="deedDate"
            name="deedDate"
            type="date"
            value={formData.deedDate ? formData.deedDate.slice(0, 10) : ""}
            onChange={(e) => onChange("deedDate", e.target.value || null)}
            disabled={disabled}
            className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="decreeNo"
            className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
          >
            Nomor SK Kemenkumham (Pengesahan)
          </label>
          <input
            id="decreeNo"
            name="decreeNo"
            type="text"
            value={formData.decreeNo ?? ""}
            onChange={(e) => onChange("decreeNo", e.target.value || null)}
            disabled={disabled}
            placeholder="Contoh: AHU-0012345.AH.01.04.Tahun 2020"
            className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
          />
        </div>

        <div>
          <label
            htmlFor="decreeDate"
            className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
          >
            Tanggal SK Kemenkumham
          </label>
          <input
            id="decreeDate"
            name="decreeDate"
            type="date"
            value={formData.decreeDate ? formData.decreeDate.slice(0, 10) : ""}
            onChange={(e) => onChange("decreeDate", e.target.value || null)}
            disabled={disabled}
            className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="letterheadNote"
          className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
        >
          Catatan Kaki Kop Surat Resmi (Letterhead Note)
        </label>
        <textarea
          id="letterheadNote"
          name="letterheadNote"
          rows={3}
          value={formData.letterheadNote ?? ""}
          onChange={(e) => onChange("letterheadNote", e.target.value || null)}
          disabled={disabled}
          placeholder="Teks keterangan legalitas yang dicetak pada bagian bawah/kop surat resmi..."
          className="shadow-xs focus:outline-hidden mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
        />
      </div>
    </div>
  );
}

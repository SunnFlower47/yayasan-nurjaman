"use client";

import { Input } from "@/components/shared/Input";
import { Textarea } from "@/components/shared/Textarea";
import { DatePicker } from "@/components/shared/DatePicker";
import type { UpdateFoundationProfileInput } from "../schemas/profile.schema";

interface Props {
  formData: UpdateFoundationProfileInput;
  onChange: (field: keyof UpdateFoundationProfileInput, value: string | null) => void;
  disabled: boolean;
}

export function ProfileLegalTab({ formData, onChange, disabled }: Props) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Input
          id="deedNo"
          name="deedNo"
          label="Nomor Akta Notaris Pendirian"
          value={formData.deedNo ?? ""}
          onChange={(e) => onChange("deedNo", e.target.value || null)}
          disabled={disabled}
          placeholder="Contoh: No. 12 Tanggal 15 Mei 2020"
        />
        <DatePicker
          id="deedDate"
          name="deedDate"
          label="Tanggal Akta Notaris"
          value={formData.deedDate ? formData.deedDate.slice(0, 10) : ""}
          onChange={(val) => onChange("deedDate", val || null)}
          disabled={disabled}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Input
          id="decreeNo"
          name="decreeNo"
          label="Nomor SK Kemenkumham (Pengesahan)"
          value={formData.decreeNo ?? ""}
          onChange={(e) => onChange("decreeNo", e.target.value || null)}
          disabled={disabled}
          placeholder="Contoh: AHU-0012345.AH.01.04.Tahun 2020"
        />
        <DatePicker
          id="decreeDate"
          name="decreeDate"
          label="Tanggal SK Kemenkumham"
          value={formData.decreeDate ? formData.decreeDate.slice(0, 10) : ""}
          onChange={(val) => onChange("decreeDate", val || null)}
          disabled={disabled}
        />
      </div>

      <Textarea
        id="letterheadNote"
        name="letterheadNote"
        label="Catatan Kaki Kop Surat Resmi (Letterhead Note)"
        rows={3}
        value={formData.letterheadNote ?? ""}
        onChange={(e) => onChange("letterheadNote", e.target.value || null)}
        disabled={disabled}
        placeholder="Teks keterangan legalitas yang dicetak pada bagian bawah/kop surat resmi..."
      />
    </div>
  );
}

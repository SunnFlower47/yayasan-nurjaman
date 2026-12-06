"use client";

import React, { useState } from "react";
import {
  Button,
  Checkbox,
  FormField,
  Input,
  RadioGroup,
  Select,
  Switch,
  Textarea,
} from "@/components/shared";

export function ButtonsInputsSection() {
  const [selectVal, setSelectVal] = useState("KETUA");
  const [checked, setChecked] = useState(true);
  const [radioVal, setRadioVal] = useState("comfortable");
  const [switched, setSwitched] = useState(true);
  const [note, setNote] = useState("Catatan awal formulir.");

  return (
    <section
      aria-labelledby="sec-controls"
      className="space-y-6 rounded-lg border border-border bg-card p-6"
    >
      <h2 id="sec-controls" className="font-serif text-lg font-bold text-foreground">
        1. Tombol &amp; Kontrol Formulir Dasar
      </h2>
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Button (Varian, Ukuran, Loading, Disabled)
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary">Primer</Button>
          <Button variant="secondary">Sekunder</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="danger">Bahaya</Button>
          <Button variant="ghost">Ghost</Button>
          <Button size="sm">Kecil (sm)</Button>
          <Button size="lg">Besar (lg)</Button>
          <Button isLoading>Memproses</Button>
          <Button disabled>Nonaktif</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Input
          label="Nama Lengkap"
          required
          helperText="Isi sesuai KTP resmi."
          placeholder="Mis. Ahmad Nurjaman"
        />
        <Input
          label="Nomor Induk (Error)"
          defaultValue="123"
          error="NIK wajib tepat 16 digit angka."
        />
        <Textarea
          label="Alamat Domisili"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          helperText="Maksimal 500 karakter."
        />
        <FormField
          label="Jabatan Organisasi"
          htmlFor="gallery-select"
          required
          hint="Memakai primitif Radix Select."
        >
          <Select
            id="gallery-select"
            value={selectVal}
            onValueChange={setSelectVal}
            options={[
              { value: "PEMBINA", label: "Pembina" },
              { value: "KETUA", label: "Ketua Pengurus" },
              { value: "BENDAHARA", label: "Bendahara" },
            ]}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-6 border-t border-border pt-4 md:grid-cols-3">
        <Checkbox
          checked={checked}
          onCheckedChange={setChecked}
          label="Tampilkan pada struktur publik"
          description="Kontrol Radix Checkbox aksesibel."
        />
        <RadioGroup
          ariaLabel="Kepadatan tabel contoh"
          value={radioVal}
          onValueChange={setRadioVal}
          options={[
            { value: "comfortable", label: "Mode Nyaman" },
            { value: "dense", label: "Mode Padat" },
          ]}
        />
        <Switch
          checked={switched}
          onCheckedChange={setSwitched}
          label="Aktifkan verifikasi berlapis"
          description="Radix Switch dengan label."
        />
      </div>
    </section>
  );
}

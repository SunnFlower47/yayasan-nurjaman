"use client";

import React, { useState } from "react";
import { UsersRound } from "lucide-react";
import {
  Alert,
  DatePicker,
  ImageUploader,
  MoneyInput,
  SkeletonCard,
  SkeletonTable,
  StatusBadge,
  SummaryCard,
} from "@/components/shared";

export function SpecializedInputsSection() {
  const [dateVal, setDateVal] = useState("2026-08-17");
  const [moneyVal, setMoneyVal] = useState<bigint | null>(BigInt(1250000));
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    "/brand/logo-yayasan-nurjaman.png"
  );
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  return (
    <section
      aria-labelledby="sec-specialized"
      className="space-y-6 rounded-lg border border-border bg-card p-6"
    >
      <h2 id="sec-specialized" className="font-serif text-lg font-bold text-foreground">
        2. Input Khusus, Lencana, Alert, Ringkasan &amp; Skeleton
      </h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <DatePicker
          label="Tanggal Transaksi (id-ID)"
          value={dateVal}
          onChange={setDateVal}
          required
        />
        <MoneyInput
          label="Nominal Setoran (BigInt Rupiah)"
          value={moneyVal}
          onValueChange={setMoneyVal}
          required
        />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ImageUploader
          label="Logo / Foto Anggota"
          previewUrl={previewUrl}
          onSelectFile={(f) => {
            setUploadErr(null);
            setPreviewUrl(URL.createObjectURL(f));
          }}
          onRemove={() => setPreviewUrl(null)}
        />
        <ImageUploader
          label="Contoh Kondisi Error"
          previewUrl={null}
          error={uploadErr ?? "Ukuran gambar melebihi batas maksimal 5 MB."}
          onSelectFile={() => setUploadErr(null)}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge variant="neutral">Netral</StatusBadge>
        <StatusBadge variant="primary">Utama</StatusBadge>
        <StatusBadge variant="success">Aktif</StatusBadge>
        <StatusBadge variant="warning">Tertunda</StatusBadge>
        <StatusBadge variant="danger">Ditolak</StatusBadge>
        <StatusBadge variant="info">Informasi</StatusBadge>
        <StatusBadge variant="accent">Aksen Logo (Draft)</StatusBadge>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Alert variant="info" title="Informasi Kebijakan">
          Sandi sementara hanya tampil sekali.
        </Alert>
        <Alert variant="success" title="Penyimpanan Berhasil">
          Data profil yayasan telah diperbarui.
        </Alert>
        <Alert variant="warning" title="Perhatian Akuntansi">
          Bagan akun masih berstatus draf awal.
        </Alert>
        <Alert variant="danger" title="Validasi Gagal">
          Total debit dan kredit wajib seimbang.
        </Alert>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Anggota Aktif"
          value={48}
          helperText="Data nyata direktori"
          icon={<UsersRound className="h-4 w-4" />}
          accent="primary"
        />
        <SummaryCard
          label="KTA Belum Terbit"
          value={12}
          helperText="Menunggu penerbitan"
          accent="warning"
        />
        <SkeletonCard />
      </div>
      <SkeletonTable columns={4} rows={2} />
    </section>
  );
}

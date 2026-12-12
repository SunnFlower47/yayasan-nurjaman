"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, UserPlus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button, getButtonClasses } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Select } from "@/components/shared/Select";
import { DatePicker } from "@/components/shared/DatePicker";
import { Textarea } from "@/components/shared/Textarea";
import { Alert } from "@/components/shared/Alert";
import { useToast } from "@/components/shared/Toast";
import { createMemberAction } from "../actions/member-mutations.action";
import type { MemberPositionItem } from "../types";
import {
  buildMemberCreatePayload,
  createInitialMemberForm,
  CreateMemberExtras,
  type CreateMemberFormState,
} from "./CreateMemberExtras";

export function CreateMemberPageView({
  positions = [],
}: {
  positions?: MemberPositionItem[];
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [form, setForm] = useState<CreateMemberFormState>(createInitialMemberForm);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const patch = <K extends keyof CreateMemberFormState>(
    key: K,
    val: CreateMemberFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await createMemberAction(buildMemberCreatePayload(form));
      if (!res.success || !res.data) {
        setError(res.error ?? "Gagal mendaftarkan anggota.");
        return;
      }
      notify({
        title: "Anggota Terdaftar",
        description: `${form.fullName} berhasil didaftarkan (${res.data.memberNo}).`,
        variant: "success",
      });
      router.push("/admin/anggota");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[
          { label: "Ringkasan", href: "/admin" },
          { label: "Data Anggota", href: "/admin/anggota" },
          { label: "Tambah Anggota" },
        ]}
        title="Tambah Anggota Baru"
        description="Lengkapi biodata, kontak, jabatan awal, dan nomor KTA sekaligus; nomor anggota diterbitkan otomatis tanpa celah."
        icon={<UserPlus className="h-5 w-5" aria-hidden="true" />}
        actions={
          <Link
            href="/admin/anggota"
            className={getButtonClasses({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Daftar
          </Link>
        }
      />

      {error && (
        <Alert variant="danger" title="Gagal Mendaftarkan Anggota">
          {error}
        </Alert>
      )}

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full space-y-5 rounded-lg border border-border bg-card p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              label="Nama Lengkap"
              name="fullName"
              value={form.fullName}
              onChange={(e) => patch("fullName", e.target.value)}
              required
              placeholder="Nama lengkap sesuai identitas resmi"
            />
          </div>
          <Select
            label="Jenis Kelamin"
            name="gender"
            value={form.gender}
            onValueChange={(v) => patch("gender", v)}
            options={[
              { value: "NONE", label: "Belum Dipilih" },
              { value: "L", label: "Laki-laki (L)" },
              { value: "P", label: "Perempuan (P)" },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Input
            label="NIK (16 Digit, Opsional)"
            name="nik"
            inputMode="numeric"
            maxLength={16}
            placeholder="Terenkripsi AES-256-GCM"
            helperText="Disimpan terenkripsi; hanya pengguna berizin yang dapat membuka NIK penuh."
            value={form.nik}
            onChange={(e) => patch("nik", e.target.value)}
          />
          <Input
            label="Tempat Lahir"
            name="birthPlace"
            maxLength={120}
            value={form.birthPlace}
            onChange={(e) => patch("birthPlace", e.target.value)}
            placeholder="Kota / Kabupaten kelahiran"
          />
          <DatePicker
            label="Tanggal Lahir"
            name="birthDate"
            value={form.birthDate}
            onChange={(v) => patch("birthDate", v)}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DatePicker
            label="Tanggal Bergabung"
            name="joinedOn"
            value={form.joinedOn}
            onChange={(v) => patch("joinedOn", v)}
            required
          />
          <Input
            label="Telepon / WhatsApp"
            name="phone"
            value={form.phone}
            onChange={(e) => patch("phone", e.target.value)}
            placeholder="08xx-xxxx-xxxx"
          />
          <Input
            label="Email"
            name="email"
            type="email"
            value={form.email}
            onChange={(e) => patch("email", e.target.value)}
            placeholder="nama@contoh.org"
          />
        </div>

        <Input
          label="Alamat Domisili"
          name="address"
          value={form.address}
          onChange={(e) => patch("address", e.target.value)}
          placeholder="Dusun/Kp., Desa, Kecamatan, Kabupaten"
        />

        <CreateMemberExtras
          positions={positions}
          positionId={form.positionId}
          decreeRef={form.decreeRef}
          ktaNo={form.ktaNo}
          onPositionId={(v) => patch("positionId", v)}
          onDecreeRef={(v) => patch("decreeRef", v)}
          onKtaNo={(v) => patch("ktaNo", v)}
        />

        <Textarea
          label="Catatan Tambahan (Opsional)"
          name="notes"
          rows={3}
          maxLength={1000}
          value={form.notes}
          onChange={(e) => patch("notes", e.target.value)}
          placeholder="Keterangan tambahan mengenai keanggotaan"
        />

        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Link
            href="/admin/anggota"
            className={getButtonClasses({ variant: "outline" })}
          >
            Batal
          </Link>
          <Button type="submit" isLoading={submitting}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Simpan Anggota
          </Button>
        </div>
      </form>
    </div>
  );
}

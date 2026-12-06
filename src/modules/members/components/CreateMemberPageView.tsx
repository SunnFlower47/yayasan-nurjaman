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
import { Alert } from "@/components/shared/Alert";
import { useToast } from "@/components/shared/Toast";
import { createMemberAction } from "../actions/member-mutations.action";

export function CreateMemberPageView() {
  const router = useRouter();
  const { notify } = useToast();
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState<string>("NONE");
  const [nik, setNik] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [joinedOn, setJoinedOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await createMemberAction({
        fullName,
        gender: gender === "L" || gender === "P" ? gender : null,
        nik: nik.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        joinedOn,
        showPublic: false,
      });
      if (!res.success || !res.data) {
        setError(res.error ?? "Gagal mendaftarkan anggota.");
        return;
      }
      notify({
        title: "Anggota Terdaftar",
        description: `${fullName} berhasil didaftarkan dengan nomor ${res.data.memberNo}.`,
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
        description="Nomor anggota diterbitkan berurutan otomatis tanpa celah; privasi bawaan tidak publik."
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
        className="max-w-3xl space-y-5 rounded-lg border border-border bg-card p-6"
      >
        <Input
          label="Nama Lengkap"
          name="fullName"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
          placeholder="Nama lengkap sesuai identitas resmi"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Jenis Kelamin"
            name="gender"
            value={gender}
            onValueChange={setGender}
            options={[
              { value: "NONE", label: "Belum Dipilih" },
              { value: "L", label: "Laki-laki (L)" },
              { value: "P", label: "Perempuan (P)" },
            ]}
          />
          <DatePicker
            label="Tanggal Bergabung"
            name="joinedOn"
            value={joinedOn}
            onChange={setJoinedOn}
            required
          />
        </div>

        <Input
          label="NIK (16 Digit, Opsional)"
          name="nik"
          inputMode="numeric"
          maxLength={16}
          placeholder="Terenkripsi AES-256-GCM"
          helperText="Disimpan terenkripsi; hanya pengguna berizin yang dapat membuka NIK penuh."
          value={nik}
          onChange={(e) => setNik(e.target.value)}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Telepon / WhatsApp"
            name="phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="08xx-xxxx-xxxx"
          />
          <Input
            label="Email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@contoh.org"
          />
        </div>

        <Input
          label="Alamat Domisili"
          name="address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Dusun/Kp., Desa, Kecamatan, Kabupaten"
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

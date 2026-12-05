"use client";

import React, { useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Alert } from "@/components/shared/Alert";
import { createMemberAction } from "../actions/member-mutations.action";
import type { MemberPositionItem } from "../types";
import { CreateMemberExtras } from "./CreateMemberExtras";

interface CreateMemberDialogProps {
  open: boolean;
  positions: MemberPositionItem[];
  onClose: () => void;
  onCreated: (created: { id: string; memberNo: string; ktaNo: string | null }) => void;
}

function buildCreatePayload(fields: {
  fullName: string;
  gender: "" | "L" | "P";
  nik: string;
  phone: string;
  email: string;
  address: string;
  joinedOn: string;
  positionId: string;
  decreeRef: string;
  ktaNo: string;
}) {
  return {
    fullName: fields.fullName,
    gender: fields.gender || null,
    nik: fields.nik.trim() || undefined,
    phone: fields.phone.trim() || undefined,
    email: fields.email.trim() || undefined,
    address: fields.address.trim() || undefined,
    joinedOn: fields.joinedOn,
    positionId: fields.positionId || null,
    decreeRef: fields.positionId ? fields.decreeRef.trim() || undefined : undefined,
    ktaNo: fields.ktaNo.trim() || undefined,
    showPublic: false,
  };
}

export function CreateMemberDialog({
  open,
  positions,
  onClose,
  onCreated,
}: CreateMemberDialogProps) {
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState<"" | "L" | "P">("");
  const [nik, setNik] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [joinedOn, setJoinedOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [positionId, setPositionId] = useState("");
  const [decreeRef, setDecreeRef] = useState("");
  const [ktaNo, setKtaNo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  function resetFields() {
    setFullName("");
    setGender("");
    setNik("");
    setPhone("");
    setEmail("");
    setAddress("");
    setPositionId("");
    setDecreeRef("");
    setKtaNo("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await createMemberAction(
        buildCreatePayload({
          fullName,
          gender,
          nik,
          phone,
          email,
          address,
          joinedOn,
          positionId,
          decreeRef,
          ktaNo,
        })
      );
      if (!res.success || !res.data) {
        setError(res.error ?? "Gagal mendaftarkan anggota.");
        return;
      }
      resetFields();
      onClose();
      onCreated(res.data);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-member-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="create-member-title"
              className="text-base font-semibold text-stone-900"
            >
              Tambah Anggota Baru
            </h2>
            <p className="text-xs text-stone-500">
              Nomor anggota otomatis &amp; berurutan tanpa celah; privasi default tidak
              publik.
            </p>
          </div>
        </div>

        {error && (
          <Alert variant="danger" className="mb-4">
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            label="Nama Lengkap"
            name="fullName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700">
                Jenis Kelamin
              </label>
              <select
                name="gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as "" | "L" | "P")}
                className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-800"
              >
                <option value="">-- Pilih --</option>
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </select>
            </div>
            <Input
              label="Tanggal Bergabung"
              name="joinedOn"
              type="date"
              value={joinedOn}
              onChange={(e) => setJoinedOn(e.target.value)}
              required
            />
          </div>
          <Input
            label="NIK (16 Digit, Opsional)"
            name="nik"
            inputMode="numeric"
            maxLength={16}
            placeholder="Terenkripsi AES-256-GCM"
            value={nik}
            onChange={(e) => setNik(e.target.value)}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Telepon / WhatsApp"
              name="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Input
              label="Email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Input
            label="Alamat Domisili"
            name="address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <CreateMemberExtras
            positions={positions}
            positionId={positionId}
            decreeRef={decreeRef}
            ktaNo={ktaNo}
            onPositionId={setPositionId}
            onDecreeRef={setDecreeRef}
            onKtaNo={setKtaNo}
          />
          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button type="submit" isLoading={submitting}>
              Simpan Anggota
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

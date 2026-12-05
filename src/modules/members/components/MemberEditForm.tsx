"use client";

import React, { useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Alert } from "@/components/shared/Alert";
import { updateMemberAction } from "../actions/member-mutations.action";
import { revealMemberNikAction } from "../actions/member-nik.action";
import type { MemberDetailRecord, MemberStatusType } from "../types";
import { MemberNikBox } from "./MemberNikBox";

interface MemberEditFormProps {
  member: MemberDetailRecord;
  canUpdate: boolean;
  canViewNik: boolean;
  onSaved: () => void;
  onRequireReauth: (retry: () => Promise<void>) => void;
}

function formatDateInput(d: Date | null): string {
  return d ? new Date(d).toISOString().slice(0, 10) : "";
}

export function MemberEditForm({
  member,
  canUpdate,
  canViewNik,
  onSaved,
  onRequireReauth,
}: MemberEditFormProps) {
  const [fullName, setFullName] = useState(member.fullName);
  const [gender, setGender] = useState(member.gender ?? "");
  const [birthPlace, setBirthPlace] = useState(member.birthPlace ?? "");
  const [birthDate, setBirthDate] = useState(formatDateInput(member.birthDate));
  const [newNik, setNewNik] = useState("");
  const [clearNik, setClearNik] = useState(false);
  const [revealedNik, setRevealedNik] = useState<string | null>(null);
  const [phone, setPhone] = useState(member.phone ?? "");
  const [email, setEmail] = useState(member.email ?? "");
  const [address, setAddress] = useState(member.address ?? "");
  const [status, setStatus] = useState<MemberStatusType>(member.status);
  const [joinedOn, setJoinedOn] = useState(formatDateInput(member.joinedOn));
  const [leftOn, setLeftOn] = useState(formatDateInput(member.leftOn));
  const [showPublic, setShowPublic] = useState(member.showPublic);
  const [notes, setNotes] = useState(member.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "danger";
    text: string;
  } | null>(null);

  async function handleRevealNik(): Promise<void> {
    const res = await revealMemberNikAction(member.id);
    if (res.requiresReauth) {
      onRequireReauth(handleRevealNik);
      return;
    }
    if (!res.success || !res.data) {
      setFeedback({ variant: "danger", text: res.error ?? "Gagal membuka NIK penuh." });
      return;
    }
    setRevealedNik(res.data.nik);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const nikMode = clearNik ? "CLEAR" : newNik.trim() ? "SET" : "KEEP";
      const res = await updateMemberAction({
        memberId: member.id,
        version: member.version,
        fullName,
        gender: gender ? (gender as "L" | "P") : null,
        birthPlace,
        birthDate,
        nik: nikMode === "SET" ? newNik.trim() : undefined,
        nikMode,
        phone,
        email,
        address,
        status,
        joinedOn,
        leftOn,
        showPublic,
        notes,
      });
      if (!res.success) {
        setFeedback({
          variant: "danger",
          text: res.error ?? "Gagal memperbarui anggota.",
        });
        return;
      }
      setNewNik("");
      setClearNik(false);
      setFeedback({ variant: "success", text: "Data anggota berhasil diperbarui." });
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-6"
    >
      <div className="flex items-center justify-between border-b border-stone-100 pb-3">
        <h2 className="text-base font-semibold text-stone-900">
          Profil Anggota ({member.memberNo})
        </h2>
        <span className="font-mono text-xs text-stone-500">Versi #{member.version}</span>
      </div>
      {feedback && <Alert variant={feedback.variant}>{feedback.text}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Nama Lengkap"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          disabled={!canUpdate}
          required
        />
        <div>
          <label className="mb-1 block text-sm font-medium text-stone-700">
            Jenis Kelamin
          </label>
          <select
            value={gender}
            disabled={!canUpdate}
            onChange={(e) => setGender(e.target.value)}
            className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm disabled:bg-stone-50"
          >
            <option value="">-- Belum dipilih --</option>
            <option value="L">Laki-laki</option>
            <option value="P">Perempuan</option>
          </select>
        </div>
        <Input
          label="Tempat Lahir"
          value={birthPlace}
          onChange={(e) => setBirthPlace(e.target.value)}
          disabled={!canUpdate}
        />
        <Input
          label="Tanggal Lahir"
          type="date"
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
          disabled={!canUpdate}
        />
        <Input
          label="Telepon / WhatsApp"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          disabled={!canUpdate}
        />
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={!canUpdate}
        />
      </div>
      <Input
        label="Alamat Domisili"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        disabled={!canUpdate}
      />
      <MemberNikBox
        hasNik={member.hasNik}
        maskedNik={member.maskedNik}
        revealedNik={revealedNik}
        newNik={newNik}
        clearNik={clearNik}
        canUpdate={canUpdate}
        canViewNik={canViewNik}
        onReveal={() => void handleRevealNik()}
        onNewNikChange={setNewNik}
        onClearNikChange={setClearNik}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-stone-700">
            Status Keanggotaan
          </label>
          <select
            value={status}
            disabled={!canUpdate}
            onChange={(e) => setStatus(e.target.value as MemberStatusType)}
            className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm disabled:bg-stone-50"
          >
            <option value="ACTIVE">Aktif</option>
            <option value="INACTIVE">Nonaktif</option>
            <option value="RESIGNED">Mengundurkan Diri</option>
          </select>
        </div>
        <Input
          label="Tanggal Bergabung"
          type="date"
          value={joinedOn}
          onChange={(e) => setJoinedOn(e.target.value)}
          disabled={!canUpdate}
          required
        />
        <Input
          label="Tanggal Berhenti / Keluar"
          type="date"
          value={leftOn}
          onChange={(e) => setLeftOn(e.target.value)}
          disabled={!canUpdate}
        />
      </div>
      <label className="flex items-center gap-2 text-xs text-stone-700">
        <input
          type="checkbox"
          checked={showPublic}
          disabled={!canUpdate}
          onChange={(e) => setShowPublic(e.target.checked)}
        />
        Izinkan tampil di direktori publik nanti (<code>show_public</code>, nonaktif
        secara bawaan sampai Fase 9)
      </label>
      <Input
        label="Catatan Internal Sekretariat"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        disabled={!canUpdate}
      />
      {canUpdate && (
        <div className="flex justify-end">
          <Button type="submit" isLoading={saving}>
            <Save className="h-4 w-4" /> Simpan Perubahan
          </Button>
        </div>
      )}
    </form>
  );
}

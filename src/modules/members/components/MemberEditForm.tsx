"use client";

import React, { useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Select } from "@/components/shared/Select";
import { DatePicker } from "@/components/shared/DatePicker";
import { Checkbox } from "@/components/shared/Checkbox";
import { StatusBadge } from "@/components/shared/StatusBadge";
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

function resolveNikMode(clearNik: boolean, newNik: string): "CLEAR" | "SET" | "KEEP" {
  if (clearNik) return "CLEAR";
  return newNik.trim() ? "SET" : "KEEP";
}

export function MemberEditForm({
  member,
  canUpdate,
  canViewNik,
  onSaved,
  onRequireReauth,
}: MemberEditFormProps) {
  const [fullName, setFullName] = useState(member.fullName);
  const [gender, setGender] = useState(member.gender ?? "NONE");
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
      const nikMode = resolveNikMode(clearNik, newNik);
      const res = await updateMemberAction({
        memberId: member.id,
        version: member.version,
        fullName,
        gender: gender === "L" || gender === "P" ? gender : null,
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
      className="space-y-4 rounded-lg border border-border bg-card p-6"
    >
      <div className="flex items-center justify-between border-b border-border pb-3">
        <h2 className="text-base font-semibold text-foreground">
          Profil Anggota ({member.memberNo})
        </h2>
        <StatusBadge variant="neutral" className="font-mono">
          Versi #{member.version}
        </StatusBadge>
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
        <Select
          label="Jenis Kelamin"
          value={gender}
          disabled={!canUpdate}
          onValueChange={setGender}
          options={[
            { value: "NONE", label: "Belum dipilih" },
            { value: "L", label: "Laki-laki (L)" },
            { value: "P", label: "Perempuan (P)" },
          ]}
        />
        <Input
          label="Tempat Lahir"
          value={birthPlace}
          onChange={(e) => setBirthPlace(e.target.value)}
          disabled={!canUpdate}
        />
        <DatePicker
          label="Tanggal Lahir"
          value={birthDate}
          onChange={setBirthDate}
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
        <Select
          label="Status Keanggotaan"
          value={status}
          disabled={!canUpdate}
          onValueChange={(v) => setStatus(v as MemberStatusType)}
          options={[
            { value: "ACTIVE", label: "Aktif" },
            { value: "INACTIVE", label: "Nonaktif" },
            { value: "RESIGNED", label: "Mengundurkan Diri" },
          ]}
        />
        <DatePicker
          label="Tanggal Bergabung"
          value={joinedOn}
          onChange={setJoinedOn}
          disabled={!canUpdate}
          required
        />
        <DatePicker
          label="Tanggal Berhenti / Keluar"
          value={leftOn}
          onChange={setLeftOn}
          disabled={!canUpdate}
        />
      </div>

      <Checkbox
        label="Izinkan tampil di direktori publik nanti (nonaktif secara bawaan)"
        checked={showPublic}
        disabled={!canUpdate}
        onCheckedChange={setShowPublic}
      />

      <Input
        label="Catatan Internal Sekretariat"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        disabled={!canUpdate}
      />

      {canUpdate && (
        <div className="flex justify-end border-t border-border pt-3">
          <Button type="submit" isLoading={saving}>
            <Save className="h-4 w-4" aria-hidden="true" />
            Simpan Perubahan
          </Button>
        </div>
      )}
    </form>
  );
}

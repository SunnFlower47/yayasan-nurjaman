"use client";

import React, { useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Alert } from "@/components/shared/Alert";
import { updateUserAction } from "../actions/user-mutations.action";
import type { RoleMatrixItem, UserDetailRecord } from "../types";

interface UserEditFormProps {
  user: UserDetailRecord;
  roles: RoleMatrixItem[];
  isSelf: boolean;
  canUpdate: boolean;
  canManageSuperAdmin: boolean;
  onSaved: () => void;
  onRequireReauth: (retry: () => Promise<void>) => void;
}

export function UserEditForm({
  user,
  roles,
  isSelf,
  canUpdate,
  canManageSuperAdmin,
  onSaved,
  onRequireReauth,
}: UserEditFormProps) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [selectedRoles, setSelectedRoles] = useState<string[]>(
    user.roles.map((r) => r.code)
  );
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function toggleRole(code: string) {
    setSelectedRoles((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code]
    );
  }

  async function submitSave() {
    setError(null);
    setMessage(null);
    setSaving(true);
    try {
      const res = await updateUserAction({
        userId: user.id,
        version: user.version,
        name,
        email,
        roleCodes: selectedRoles,
      });
      if (res.requiresReauth) {
        onRequireReauth(submitSave);
        return;
      }
      if (!res.success) {
        setError(res.error || "Gagal menyimpan perubahan.");
        return;
      }
      setMessage("Profil dan peran pengguna berhasil diperbarui.");
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submitSave();
      }}
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-6"
    >
      <div className="flex items-center justify-between border-b border-stone-100 pb-3">
        <h2 className="text-base font-semibold text-stone-900">
          Identitas &amp; Penugasan Peran
        </h2>
        <span className="font-mono text-xs text-stone-500">Versi #{user.version}</span>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {message && <Alert variant="success">{message}</Alert>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Nama Lengkap"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={!canUpdate}
          required
        />
        <Input
          label="Email Resmi"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={!canUpdate}
          required
        />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium text-stone-700">
          Peran Pengguna{" "}
          {isSelf && (
            <span className="text-xs font-normal text-amber-700">
              (Peran akun sendiri terkunci)
            </span>
          )}
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {roles.map((role) => {
            const blocked =
              !canUpdate ||
              isSelf ||
              (role.code === "SUPER_ADMIN" && !canManageSuperAdmin);
            return (
              <label
                key={role.code}
                className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${
                  blocked
                    ? "cursor-not-allowed border-stone-200 bg-stone-50 text-stone-400"
                    : "cursor-pointer border-stone-200 hover:bg-stone-50"
                }`}
              >
                <input
                  type="checkbox"
                  disabled={blocked}
                  checked={selectedRoles.includes(role.code)}
                  onChange={() => toggleRole(role.code)}
                  className="rounded border-stone-300 text-emerald-700"
                />
                <span className="font-medium text-stone-800">{role.name}</span>
              </label>
            );
          })}
        </div>
      </div>

      {canUpdate && (
        <div className="flex justify-end pt-2">
          <Button type="submit" isLoading={saving} disabled={selectedRoles.length === 0}>
            <Save className="h-4 w-4" />
            Simpan Perubahan
          </Button>
        </div>
      )}
    </form>
  );
}

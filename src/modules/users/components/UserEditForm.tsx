"use client";

import React, { useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Alert } from "@/components/shared/Alert";
import { Checkbox } from "@/components/shared/Checkbox";
import { StatusBadge } from "@/components/shared/StatusBadge";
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
      className="space-y-4 rounded-lg border border-border bg-card p-6"
    >
      <div className="flex items-center justify-between border-b border-border pb-3">
        <h2 className="text-base font-semibold text-foreground">
          Identitas &amp; Penugasan Peran
        </h2>
        <StatusBadge variant="neutral" className="font-mono">
          Versi #{user.version}
        </StatusBadge>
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
        <p className="text-sm font-medium text-neutral-800">
          Peran Pengguna{" "}
          {isSelf && (
            <span className="text-xs font-normal text-amber-800">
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
              <div
                key={role.code}
                className={`rounded-md border px-3 py-2 ${
                  blocked
                    ? "border-border bg-neutral-50 text-muted-foreground"
                    : "border-border bg-background hover:bg-neutral-50"
                }`}
              >
                <Checkbox
                  label={role.name}
                  disabled={blocked}
                  checked={selectedRoles.includes(role.code)}
                  onCheckedChange={() => toggleRole(role.code)}
                />
              </div>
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

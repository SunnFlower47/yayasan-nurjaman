"use client";

import React, { useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Alert } from "@/components/shared/Alert";
import { createUserAction } from "../actions/user-mutations.action";
import type { RoleMatrixItem } from "../types";

interface CreateUserDialogProps {
  open: boolean;
  roles: RoleMatrixItem[];
  canManageSuperAdmin: boolean;
  onClose: () => void;
  onCreated: (res: { username: string; tempPassword: string }) => void;
  onRequireReauth: (retryAction: () => Promise<void>) => void;
}

export function CreateUserDialog({
  open,
  roles,
  canManageSuperAdmin,
  onClose,
  onCreated,
  onRequireReauth,
}: CreateUserDialogProps) {
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  function toggleRole(code: string) {
    setSelectedRoles((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code]
    );
  }

  async function submitCreate() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await createUserAction({
        username,
        name,
        email,
        roleCodes: selectedRoles,
      });
      if (res.requiresReauth) {
        onRequireReauth(submitCreate);
        return;
      }
      if (!res.success || !res.data) {
        setError(res.error || "Gagal membuat akun pengguna.");
        return;
      }
      setUsername("");
      setName("");
      setEmail("");
      setSelectedRoles([]);
      onClose();
      onCreated({ username: res.data.username, tempPassword: res.data.tempPassword });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-user-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-stone-900/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h2 id="create-user-title" className="text-base font-semibold text-stone-900">
              Tambah Akun Pengurus Baru
            </h2>
            <p className="text-xs text-stone-500">
              Sandi sementara dibuat otomatis &amp; pengguna wajib ganti sandi + 2FA saat
              masuk.
            </p>
          </div>
        </div>

        {error && (
          <Alert variant="danger" className="mb-4">
            {error}
          </Alert>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitCreate();
          }}
          className="space-y-4"
        >
          <Input
            label="Username"
            name="username"
            placeholder="misal: bendahara.budi"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <Input
            label="Nama Lengkap"
            name="name"
            placeholder="Nama lengkap pengurus"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Email Resmi"
            name="email"
            type="email"
            placeholder="nama@yayasan-nurjaman.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="space-y-2">
            <p className="text-sm font-medium text-stone-700">Penugasan Peran</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {roles.map((role) => {
                const blocked = role.code === "SUPER_ADMIN" && !canManageSuperAdmin;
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
                      value={role.code}
                      disabled={blocked}
                      checked={selectedRoles.includes(role.code)}
                      onChange={() => toggleRole(role.code)}
                      className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-600"
                    />
                    <span className="font-medium text-stone-800">{role.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button
              type="submit"
              isLoading={submitting}
              disabled={selectedRoles.length === 0}
            >
              Buat Akun
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import {
  Alert,
  Button,
  Checkbox,
  Input,
  PageHeader,
  useToast,
} from "@/components/shared";
import { createUserAction } from "../actions/user-mutations.action";
import type { RoleMatrixItem } from "../types";
import { ReauthDialog, type ReauthenticateHandler } from "./ReauthDialog";
import { TempPasswordDialog } from "./TempPasswordDialog";

interface CreateUserPageViewProps {
  roles: RoleMatrixItem[];
  canManageSuperAdmin: boolean;
  onReauthenticate: ReauthenticateHandler;
}

export function CreateUserPageView({
  roles,
  canManageSuperAdmin,
  onReauthenticate,
}: CreateUserPageViewProps) {
  const router = useRouter();
  const { notify } = useToast();
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [tempCreds, setTempCreds] = useState<{
    username: string;
    tempPassword: string;
  } | null>(null);
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  function toggleRole(code: string, checked: boolean) {
    setSelectedRoles((prev) =>
      checked ? [...prev, code] : prev.filter((item) => item !== code)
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
        setPendingRetry(() => submitCreate);
        return;
      }
      if (!res.success || !res.data) {
        setError(res.error || "Gagal membuat akun pengguna.");
        return;
      }
      notify({
        title: "Akun Berhasil Dibuat",
        description: `Pengguna @${res.data.username} siap memakai sandi sementara.`,
        variant: "success",
      });
      setTempCreds({ username: res.data.username, tempPassword: res.data.tempPassword });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[
          { label: "Ringkasan", href: "/admin" },
          { label: "Pengguna", href: "/admin/pengguna" },
          { label: "Tambah Akun" },
        ]}
        title="Tambah Akun Pengurus Baru"
        description="Sandi sementara dibuat otomatis sekali lihat; pengguna wajib mengganti sandi dan mengaktifkan 2FA saat masuk pertama kali."
        icon={<UserPlus className="h-5 w-5" />}
      />

      <div className="max-w-2xl rounded-lg border border-border bg-card p-6">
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
          className="space-y-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          </div>

          <Input
            label="Email Resmi"
            name="email"
            type="email"
            placeholder="nama@yayasan-nurjaman.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="space-y-2.5 border-t border-border pt-4">
            <p className="text-sm font-medium text-neutral-800">
              Penugasan Peran <span className="text-danger">*</span>
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {roles.map((role) => {
                const blocked = role.code === "SUPER_ADMIN" && !canManageSuperAdmin;
                return (
                  <div
                    key={role.code}
                    className="bg-neutral-50/60 rounded-md border border-border p-3"
                  >
                    <Checkbox
                      checked={selectedRoles.includes(role.code)}
                      disabled={blocked}
                      onCheckedChange={(checked) => toggleRole(role.code, checked)}
                      label={role.name}
                      description={blocked ? "Khusus Super Admin" : role.code}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <Link
              href="/admin/pengguna"
              className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 text-sm font-medium text-foreground hover:bg-neutral-50"
            >
              Batal
            </Link>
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

      <TempPasswordDialog
        username={tempCreds?.username ?? ""}
        tempPassword={tempCreds?.tempPassword ?? null}
        onClose={() => {
          setTempCreds(null);
          router.push("/admin/pengguna");
          router.refresh();
        }}
      />

      <ReauthDialog
        open={Boolean(pendingRetry)}
        onClose={() => setPendingRetry(null)}
        onReauthenticate={onReauthenticate}
        onSuccess={async () => {
          const fn = pendingRetry;
          setPendingRetry(null);
          if (fn) await fn();
        }}
      />
    </div>
  );
}

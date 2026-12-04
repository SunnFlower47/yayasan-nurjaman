"use client";

import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Alert } from "@/components/shared/Alert";

export type ReauthenticateHandler = (input: {
  password: string;
  totpCode: string;
}) => Promise<{ success: boolean; error?: string | undefined }>;

interface ReauthDialogProps {
  open: boolean;
  onClose: () => void;
  onReauthenticate: ReauthenticateHandler;
  onSuccess: () => void | Promise<void>;
}

export function ReauthDialog({
  open,
  onClose,
  onReauthenticate,
  onSuccess,
}: ReauthDialogProps) {
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await onReauthenticate({ password, totpCode });
      if (!res.success) {
        setError(res.error || "Verifikasi ulang gagal.");
        return;
      }
      setPassword("");
      setTotpCode("");
      onClose();
      await onSuccess();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reauth-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="reauth-dialog-title"
              className="text-base font-semibold text-stone-900"
            >
              Konfirmasi Identitas Ulang
            </h2>
            <p className="text-xs text-stone-500">
              Aksi sensitif mewajibkan verifikasi kata sandi dan kode 2FA TOTP (valid 5
              menit).
            </p>
          </div>
        </div>

        {error && (
          <Alert variant="danger" className="mb-4">
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Kata Sandi Anda"
            type="password"
            name="reauthPassword"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
          <Input
            label="Kode 2FA TOTP (6 digit)"
            type="text"
            name="reauthTotp"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button type="submit" isLoading={submitting}>
              Verifikasi &amp; Lanjutkan
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

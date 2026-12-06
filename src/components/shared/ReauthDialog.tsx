"use client";

import React, { useState } from "react";
import { Alert, Button, Dialog, Input } from "@/components/shared";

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
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !submitting) onClose();
      }}
      title="Konfirmasi Identitas Ulang"
      description="Aksi sensitif mewajibkan verifikasi kata sandi dan kode 2FA TOTP (valid 5 menit)."
      maxWidthClass="max-w-md"
    >
      {error && <Alert variant="danger">{error}</Alert>}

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
          className="font-mono tabular-nums tracking-widest"
        />
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" isLoading={submitting}>
            Verifikasi &amp; Lanjutkan
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Alert, Button, Dialog } from "@/components/shared";

interface TempPasswordDialogProps {
  username: string;
  tempPassword: string | null;
  onClose: () => void;
}

export function TempPasswordDialog({
  username,
  tempPassword,
  onClose,
}: TempPasswordDialogProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!tempPassword) return;
    await navigator.clipboard.writeText(tempPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Dialog
      open={Boolean(tempPassword)}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title="Kata Sandi Sementara (Ditampilkan Sekali)"
      description={`Akun: @${username}`}
      maxWidthClass="max-w-md"
      footer={
        <Button type="button" onClick={onClose}>
          Saya Sudah Menyalinnya
        </Button>
      }
    >
      <Alert variant="warning">
        Salin dan sampaikan kata sandi ini melalui saluran aman. Sandi tidak disimpan
        dalam teks biasa dan tidak dapat dilihat kembali setelah jendela ini ditutup.
      </Alert>

      <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-neutral-50 px-3 py-2.5">
        <code
          data-testid="temp-password-value"
          className="select-all break-all font-mono text-sm font-semibold text-foreground"
        >
          {tempPassword ?? ""}
        </code>
        <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
          {copied ? (
            <Check className="h-4 w-4 text-primary" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
          {copied ? "Tersalin" : "Salin"}
        </Button>
      </div>
    </Dialog>
  );
}

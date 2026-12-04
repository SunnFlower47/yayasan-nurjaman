"use client";

import React, { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";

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

  if (!tempPassword) return null;

  async function handleCopy() {
    if (!tempPassword) return;
    await navigator.clipboard.writeText(tempPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="temp-pass-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 id="temp-pass-title" className="text-base font-semibold text-stone-900">
              Kata Sandi Sementara (Ditampilkan Sekali)
            </h2>
            <p className="text-xs text-stone-500">Akun: @{username}</p>
          </div>
        </div>

        <Alert variant="warning" className="mb-4">
          Salin dan sampaikan kata sandi ini melalui saluran aman. Sandi tidak disimpan
          dalam teks biasa dan tidak dapat dilihat kembali setelah jendela ini ditutup.
        </Alert>

        <div className="mb-5 flex items-center justify-between gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5">
          <code
            data-testid="temp-password-value"
            className="select-all break-all font-mono text-sm font-semibold text-stone-900"
          >
            {tempPassword}
          </code>
          <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
            {copied ? (
              <Check className="h-4 w-4 text-emerald-700" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copied ? "Tersalin" : "Salin"}
          </Button>
        </div>

        <div className="flex justify-end">
          <Button type="button" onClick={onClose}>
            Saya Sudah Menyalinnya
          </Button>
        </div>
      </div>
    </div>
  );
}

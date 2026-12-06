"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import {
  confirm2FaSetupAction,
  type Setup2FaActionResult,
} from "../actions/setup-2fa.action";
import { Alert, Button, Checkbox, Input } from "@/components/shared";

interface Props {
  qrDataUrl: string;
  base32Secret: string;
}

function RecoveryCodesStep({ recoveryCodes }: { recoveryCodes: string[] }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);

  function handleCopyCodes() {
    navigator.clipboard.writeText(recoveryCodes.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-5">
      <Alert variant="warning" title="Simpan Kode Pemulihan Anda!">
        Kode ini hanya ditampilkan SATU KALI. Gunakan kode cadangan apabila Anda
        kehilangan akses ke aplikasi autentikator.
      </Alert>

      <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-neutral-50 p-3 font-mono text-xs tabular-nums text-foreground">
        {recoveryCodes.map((code) => (
          <div
            key={code}
            className="rounded border border-border bg-card px-2 py-1.5 text-center font-semibold"
          >
            {code}
          </div>
        ))}
      </div>

      <Button type="button" variant="outline" size="sm" onClick={handleCopyCodes}>
        {copied ? "Tersalin ke Clipboard" : "Salin Seluruh Kode"}
      </Button>

      <Checkbox
        checked={acknowledged}
        onCheckedChange={setAcknowledged}
        label="Saya telah mencatat 10 kode pemulihan di tempat aman."
      />

      <Button
        type="button"
        variant="primary"
        className="w-full"
        disabled={!acknowledged}
        onClick={() => {
          router.push("/admin");
          router.refresh();
        }}
      >
        Lanjutkan ke Panel Administrasi
      </Button>
    </div>
  );
}

export function TwoFactorSetupForm({ qrDataUrl, base32Secret }: Props) {
  const [state, formAction, isPending] = useActionState<
    Setup2FaActionResult | null,
    FormData
  >(confirm2FaSetupAction, null);

  const recoveryCodes = state?.recoveryCodes;
  if (recoveryCodes && recoveryCodes.length > 0) {
    return <RecoveryCodesStep recoveryCodes={recoveryCodes} />;
  }

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && (
        <Alert variant="danger" title="Verifikasi Gagal">
          {state.error}
        </Alert>
      )}

      <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-neutral-50 p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={qrDataUrl}
          alt="Kode QR Autentikator 2FA"
          className="h-44 w-44 rounded-md border border-border bg-white p-1"
        />
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Pindai kode QR menggunakan aplikasi autentikator (Google Authenticator / Authy).
        </p>
      </div>

      <div className="rounded-md border border-border bg-neutral-50 p-3">
        <span className="block text-xs text-muted-foreground">Kunci Manual:</span>
        <code className="break-all font-mono text-xs font-semibold tracking-wider text-foreground">
          {base32Secret}
        </code>
      </div>

      <Input
        id="code"
        name="code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        label="Kode Verifikasi 6 Digit"
        placeholder="Contoh: 123456"
        helperText="Masukkan 6 angka aktif dari aplikasi autentikator Anda."
        required
        disabled={isPending}
        className="font-mono tabular-nums tracking-widest"
      />

      <Button type="submit" variant="primary" className="w-full" isLoading={isPending}>
        {isPending ? "Memverifikasi..." : "Aktifkan 2FA & Tampilkan Kode Pemulihan"}
      </Button>
    </form>
  );
}

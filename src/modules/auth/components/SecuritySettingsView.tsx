"use client";

/**
 * src/modules/auth/components/SecuritySettingsView.tsx
 * Tampilan status keamanan akun, sisa recovery codes, pembuatan ulang, dan tautan ganti sandi.
 */

import { useState } from "react";
import Link from "next/link";
import { regenerateRecoveryAction } from "../actions/regenerate-recovery.action";
import { Button, getButtonClasses } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useToast } from "@/components/shared/Toast";
import { ShieldCheck, KeyRound, RefreshCw, AlertTriangle } from "lucide-react";

interface Props {
  enrolled: boolean;
  remainingCodes: number;
}

export function SecuritySettingsView({ enrolled, remainingCodes: initialCodes }: Props) {
  const { notify } = useToast();
  const [remainingCodes, setRemainingCodes] = useState(initialCodes);
  const [newCodes, setNewCodes] = useState<string[] | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleRegenerate = async () => {
    setIsPending(true);
    setError(null);
    try {
      const res = await regenerateRecoveryAction();
      if (!res.success || !res.recoveryCodes) {
        setError(res.error || "Gagal membuat ulang kode.");
      } else {
        setNewCodes(res.recoveryCodes);
        setRemainingCodes(10);
        notify({
          title: "Kode Pemulihan Diperbarui",
          description: "10 kode cadangan baru berhasil dibuat. Simpan di tempat aman.",
          variant: "success",
        });
      }
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setIsPending(false);
    }
  };

  const handleCopyCodes = () => {
    if (!newCodes) return;
    navigator.clipboard.writeText(newCodes.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="danger" title="Aksi Gagal">
          {error}
        </Alert>
      )}

      {remainingCodes < 3 && !newCodes && (
        <Alert variant="warning" title="Perhatian: Sisa Kode Pemulihan Sedikit">
          Anda hanya memiliki {remainingCodes} kode pemulihan tersisa. Segera buat ulang
          rangkaian kode cadangan baru untuk mencegah risiko terkunci dari sistem.
        </Alert>
      )}

      <div className="rounded-lg border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-primary-200 bg-primary-50 text-primary-800">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Autentikasi Dua Faktor (2FA TOTP)
              </h2>
              <p className="text-xs text-muted-foreground">
                Wajib untuk seluruh akun pengurus sesuai standar institusional yayasan.
              </p>
            </div>
          </div>
          <StatusBadge variant={enrolled ? "success" : "warning"}>
            {enrolled ? "Aktif & Terproteksi" : "Belum Aktif"}
          </StatusBadge>
        </div>

        <div className="mt-5 flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">
              Sisa Kode Cadangan Pemulihan:{" "}
              <span
                className={
                  remainingCodes < 3
                    ? "font-bold tabular-nums text-amber-800"
                    : "font-semibold tabular-nums text-primary-800"
                }
              >
                {remainingCodes} dari 10 kode
              </span>
            </p>
            <p className="text-xs text-muted-foreground">
              Digunakan untuk masuk darurat jika perangkat Authenticator Anda hilang.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRegenerate}
            isLoading={isPending}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Buat Ulang Kode Pemulihan</span>
          </Button>
        </div>
      </div>

      {newCodes && (
        <div className="space-y-4 rounded-lg border border-amber-300 bg-warning-surface p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-yellow-900">
            <AlertTriangle className="h-4 w-4 text-amber-800" aria-hidden="true" />
            <span>Rangkaian 10 Kode Cadangan Baru Telah Dibuat</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Kode-kode lama sudah tidak berlaku. Salin dan simpan 10 kode baru ini di
            tempat yang aman.
          </p>

          <div className="grid grid-cols-2 gap-2 rounded-md border border-border bg-card p-4 font-mono text-xs tabular-nums text-foreground">
            {newCodes.map((c) => (
              <div key={c} className="rounded bg-neutral-50 px-2 py-1.5 text-center">
                {c}
              </div>
            ))}
          </div>

          <Button type="button" variant="outline" size="sm" onClick={handleCopyCodes}>
            {copied ? "Tersalin ke Clipboard!" : "Salin Seluruh Kode Baru"}
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-neutral-100 text-foreground">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">Kata Sandi Akun</h2>
            <p className="text-xs text-muted-foreground">
              Perbarui kata sandi secara berkala dengan minimal 8 karakter aman.
            </p>
          </div>
        </div>

        <Link
          href="/ganti-password"
          className={getButtonClasses({ variant: "outline", size: "sm" })}
        >
          Perbarui Kata Sandi
        </Link>
      </div>
    </div>
  );
}

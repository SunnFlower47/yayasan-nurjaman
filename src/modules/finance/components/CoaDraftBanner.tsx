"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/shared/Button";
import {
  ReauthDialog,
  type ReauthenticateHandler,
} from "@/components/shared/ReauthDialog";
import { validateCoaBySuperAdminAction } from "../actions/coa.action";
import type { CoaValidationStatus } from "../types";

export function CoaDraftBanner({
  status,
  isSuperAdmin,
  onReauthenticate,
}: {
  status: CoaValidationStatus;
  isSuperAdmin: boolean;
  onReauthenticate: ReauthenticateHandler;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reauthOpen, setReauthOpen] = useState(false);

  async function handleValidate(nextState: boolean) {
    setBusy(true);
    setError(null);
    const res = await validateCoaBySuperAdminAction(nextState);
    setBusy(false);
    if (res.requiresReauth) {
      setReauthOpen(true);
      return;
    }
    if (!res.success) {
      setError(res.error ?? "Gagal memperbarui status validasi COA.");
      return;
    }
    router.refresh();
  }

  if (status.validated) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          Bagan Akun Tervalidasi Akuntan ({status.validatedBy ?? "Super Admin"})
        </span>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <div>
          <p className="font-semibold">Bagan akun contoh, belum divalidasi akuntan</p>
          <p className="text-xs text-amber-800">
            Status saat ini: DRAFT — PERLU VERIFIKASI AKUNTAN sebelum pelaporan formal.
          </p>
          {error && <p className="mt-1 text-xs font-medium text-red-700">{error}</p>}
        </div>
      </div>

      {isSuperAdmin && (
        <Button
          size="sm"
          variant="outline"
          isLoading={busy}
          onClick={() => void handleValidate(true)}
        >
          Tandai Tervalidasi Akuntan
        </Button>
      )}

      <ReauthDialog
        open={reauthOpen}
        onClose={() => setReauthOpen(false)}
        onReauthenticate={onReauthenticate}
        onSuccess={() => handleValidate(true)}
      />
    </div>
  );
}

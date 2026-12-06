"use client";

import { useState, useActionState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  verify2FaAction,
  type Verify2FaActionResult,
} from "../actions/verify-2fa.action";
import { Alert, Button, Input } from "@/components/shared";

function TotpCodeField({ disabled }: { disabled: boolean }) {
  return (
    <Input
      id="code"
      name="code"
      type="text"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      label="Kode Autentikator 6 Digit"
      placeholder="Contoh: 123456"
      helperText="Buka aplikasi autentikator dan masukkan 6 angka yang tertera."
      required
      disabled={disabled}
      className="font-mono tabular-nums tracking-widest"
    />
  );
}

function RecoveryCodeField({ disabled }: { disabled: boolean }) {
  return (
    <Input
      id="recoveryCode"
      name="code"
      type="text"
      autoComplete="off"
      label="Kode Pemulihan Cadangan"
      placeholder="Contoh: 2ABC-4DEF-6GHK"
      helperText="Masukkan salah satu dari 10 kode pemulihan sekali pakai yang Anda simpan."
      required
      disabled={disabled}
      className="font-mono tabular-nums"
    />
  );
}

function VerificationModeSwitch({
  useRecovery,
  isPending,
  onToggle,
}: {
  useRecovery: boolean;
  isPending: boolean;
  onToggle: () => void;
}) {
  const toggleLabel = useRecovery
    ? "Kembali gunakan kode aplikasi autentikator"
    : "Tidak dapat mengakses aplikasi? Gunakan kode pemulihan";

  return (
    <div className="pt-1 text-center">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onToggle}
        disabled={isPending}
        className="text-xs text-primary-800 underline"
      >
        {toggleLabel}
      </Button>
    </div>
  );
}

export function TwoFactorVerifyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? undefined;
  const [useRecovery, setUseRecovery] = useState(false);

  const [state, formAction, isPending] = useActionState<
    Verify2FaActionResult | null,
    FormData
  >(verify2FaAction, null);

  const isSuccess = Boolean(state?.success);
  const isFormDisabled = isPending || isSuccess;

  useEffect(() => {
    if (!isSuccess) return;
    router.push(state?.redirectTo ?? "/admin");
    router.refresh();
  }, [isSuccess, router, state?.redirectTo]);

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && (
        <Alert variant="danger" title="Verifikasi Gagal">
          {state.error}
        </Alert>
      )}

      {nextPath && <input type="hidden" name="next" value={nextPath} />}
      <input type="hidden" name="useRecovery" value={String(useRecovery)} />

      {useRecovery ? (
        <RecoveryCodeField disabled={isFormDisabled} />
      ) : (
        <TotpCodeField disabled={isFormDisabled} />
      )}

      <Button
        type="submit"
        variant="primary"
        className="w-full"
        isLoading={isPending}
        disabled={isFormDisabled}
      >
        Verifikasi Masuk
      </Button>

      <VerificationModeSwitch
        useRecovery={useRecovery}
        isPending={isPending}
        onToggle={() => setUseRecovery((prev) => !prev)}
      />
    </form>
  );
}

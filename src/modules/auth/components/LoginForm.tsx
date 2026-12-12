"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { loginAction, type LoginActionResult } from "../actions/login.action";
import { Alert, Button, Input } from "@/components/shared";

function PasswordToggleButton({
  shown,
  disabled,
  onToggle,
}: {
  shown: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  const Icon = shown ? EyeOff : Eye;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
      disabled={disabled}
      className="absolute right-2.5 top-[34px] inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
    >
      <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next") || "/admin";
  const [showPassword, setShowPassword] = useState(false);
  const [isNavigating, startTransition] = useTransition();

  const [state, formAction, isPending] = useActionState<
    LoginActionResult | null,
    FormData
  >(loginAction, null);

  const redirectTarget = state?.success ? state.redirectTo : undefined;

  useEffect(() => {
    router.prefetch("/verifikasi-2fa");
    router.prefetch("/2fa/setup");
  }, [router]);

  useEffect(() => {
    if (!redirectTarget) return;
    startTransition(() => {
      router.push(redirectTarget);
    });
  }, [redirectTarget, router]);

  const isBusy = isPending || isNavigating || Boolean(redirectTarget);

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && (
        <Alert variant="danger" title="Gagal Masuk">
          {state.error}
        </Alert>
      )}

      <input type="hidden" name="next" value={nextParam} />

      <div className="space-y-4">
        <Input
          id="username"
          name="username"
          label="Nama Pengguna"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          placeholder="contoh: admin"
          disabled={isBusy}
        />

        <div className="relative">
          <Input
            id="password"
            name="password"
            label="Kata Sandi"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="Masukkan kata sandi"
            disabled={isBusy}
            className="pr-10"
          />
          <PasswordToggleButton
            shown={showPassword}
            disabled={isBusy}
            onToggle={() => setShowPassword((prev) => !prev)}
          />
        </div>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="md"
        isLoading={isBusy}
        className="w-full"
      >
        {isBusy ? "Memverifikasi..." : "Masuk ke Panel"}
      </Button>
    </form>
  );
}

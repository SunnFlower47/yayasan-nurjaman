"use client";

import React, { useId } from "react";
import { cn } from "@/lib/class-names";

export interface MoneyInputProps {
  value: bigint | null;
  onValueChange: (next: bigint | null) => void;
  label?: string | undefined;
  error?: string | undefined;
  helperText?: string | undefined;
  placeholder?: string | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  id?: string | undefined;
  name?: string | undefined;
}

const ID_INTEGER_FMT = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

/** Mem-parsing string input rupiah menjadi integer BigInt utuh (nol desimal, tanpa float). */
export function parseRupiahToBigInt(raw: string): bigint | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  return BigInt(digits);
}

/** Memformat BigInt rupiah menjadi pemisah ribuan Indonesia ("1.250.000"). */
export function formatBigIntThousands(val: bigint | null): string {
  if (val === null) return "";
  return ID_INTEGER_FMT.format(val);
}

export function MoneyInput({
  value,
  onValueChange,
  label,
  error,
  helperText = "Nilai bulat Rupiah tanpa koma desimal.",
  placeholder = "0",
  required,
  disabled,
  id: customId,
  name,
}: MoneyInputProps) {
  const generatedId = useId();
  const id = customId || generatedId;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-neutral-800">
          {label}
          {required && (
            <span className="ml-0.5 text-danger" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative flex items-center">
        <span className="pointer-events-none absolute left-3 text-sm font-semibold text-muted-foreground">
          Rp
        </span>
        <input
          id={id}
          name={name}
          type="text"
          inputMode="numeric"
          value={formatBigIntThousands(value)}
          onChange={(e) => onValueChange(parseRupiahToBigInt(e.target.value))}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          className={cn(
            "w-full rounded-md border bg-background py-2 pl-10 pr-3 text-right font-mono text-sm tabular-nums text-foreground transition-colors duration-150 placeholder:text-neutral-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-muted-foreground",
            error
              ? "border-danger focus-visible:ring-danger"
              : "border-input focus-visible:ring-ring"
          )}
        />
      </div>
      {error ? (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-muted-foreground">{helperText}</p>
      ) : null}
    </div>
  );
}

"use client";

import React, { useId } from "react";
import { cn } from "@/lib/class-names";

export interface MoneyInputProps {
  value: bigint | string | null;
  onValueChange?: ((next: bigint | null) => void) | undefined;
  onChange?: ((digits: string) => void) | undefined;
  label?: string | undefined;
  error?: string | undefined;
  helperText?: string | undefined;
  placeholder?: string | undefined;
  ariaLabel?: string | undefined;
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

function formatMoneyValue(value: bigint | string | null): string {
  if (value === null || value === "") return "";
  if (typeof value === "bigint") return ID_INTEGER_FMT.format(value);
  const digits = value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  return digits ? ID_INTEGER_FMT.format(BigInt(digits)) : "";
}

function renderMoneyFeedback(error: string | undefined, helperText: string | undefined) {
  if (error) {
    return (
      <p role="alert" className="text-xs font-medium text-red-700">
        {error}
      </p>
    );
  }
  if (helperText) return <p className="text-xs text-muted-foreground">{helperText}</p>;
  return null;
}

export function MoneyInput({
  value,
  onValueChange,
  onChange,
  label,
  error,
  helperText = "Nilai bulat Rupiah tanpa koma desimal.",
  placeholder = "0",
  ariaLabel,
  required,
  disabled,
  id: customId,
  name,
}: MoneyInputProps) {
  const generatedId = useId();
  const id = customId || generatedId;

  function handleChange(raw: string) {
    const digits = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    onChange?.(digits);
    onValueChange?.(digits ? BigInt(digits) : null);
  }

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
          aria-label={ariaLabel || label}
          value={formatMoneyValue(value)}
          onChange={(e) => handleChange(e.target.value)}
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
      {renderMoneyFeedback(error, helperText)}
    </div>
  );
}

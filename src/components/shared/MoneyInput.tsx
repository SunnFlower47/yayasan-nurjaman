"use client";

import React from "react";
import { formatRupiahDigits } from "@/lib/money";

interface MoneyInputProps {
  label?: string | undefined;
  name?: string | undefined;
  id?: string | undefined;
  value: string;
  onChange: (digits: string) => void;
  disabled?: boolean | undefined;
  required?: boolean | undefined;
  placeholder?: string | undefined;
  ariaLabel?: string | undefined;
}

export function MoneyInput({
  label,
  name,
  id,
  value,
  onChange,
  disabled = false,
  required = false,
  placeholder = "0",
  ariaLabel,
}: MoneyInputProps) {
  const inputId = id || name;
  const normalizedDigits = value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  const displayValue = normalizedDigits ? formatRupiahDigits(normalizedDigits) : "";

  return (
    <div>
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1 block text-xs font-medium text-stone-700"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <span className="pointer-events-none absolute left-3 text-xs font-semibold text-stone-500">
          Rp
        </span>
        <input
          id={inputId}
          name={name}
          type="text"
          inputMode="numeric"
          aria-label={ariaLabel || label}
          disabled={disabled}
          required={required}
          placeholder={placeholder}
          value={displayValue}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
            onChange(digits);
          }}
          className="w-full rounded-md border border-stone-300 bg-white py-2 pl-9 pr-3 text-right font-mono text-sm text-stone-900 disabled:bg-stone-100"
        />
      </div>
    </div>
  );
}

"use client";

import React, { useId } from "react";
import { Calendar } from "lucide-react";
import { cn } from "@/lib/class-names";

export interface DatePickerProps {
  value: string;
  onChange: (isoDate: string) => void;
  label?: string | undefined;
  error?: string | undefined;
  helperText?: string | undefined;
  min?: string | undefined;
  max?: string | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  id?: string | undefined;
  name?: string | undefined;
}

function formatIndonesianDate(iso: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const dt = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return null;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

export function DatePicker({
  value,
  onChange,
  label,
  error,
  helperText,
  min,
  max,
  required,
  disabled,
  id: customId,
  name,
}: DatePickerProps) {
  const generatedId = useId();
  const id = customId || generatedId;
  const formattedPreview = formatIndonesianDate(value);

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
        <Calendar
          className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <input
          id={id}
          name={name}
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          min={min}
          max={max}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          className={cn(
            "w-full rounded-md border bg-background py-2 pl-9 pr-3 text-sm tabular-nums text-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-muted-foreground",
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
      ) : (
        <p className="text-xs text-muted-foreground">
          {formattedPreview ? `Format id-ID: ${formattedPreview}` : helperText}
        </p>
      )}
    </div>
  );
}

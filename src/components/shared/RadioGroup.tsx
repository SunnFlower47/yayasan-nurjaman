"use client";

import React, { useId } from "react";
import * as RadioPrimitive from "@radix-ui/react-radio-group";
import { cn } from "@/lib/class-names";

export interface RadioOption {
  value: string;
  label: string;
  description?: string | undefined;
  disabled?: boolean | undefined;
}

export interface RadioGroupProps {
  options: RadioOption[];
  value: string;
  onValueChange: (value: string) => void;
  ariaLabel: string;
  orientation?: "vertical" | "horizontal";
  disabled?: boolean | undefined;
}

export function RadioGroup({
  options,
  value,
  onValueChange,
  ariaLabel,
  orientation = "vertical",
  disabled,
}: RadioGroupProps) {
  const baseId = useId();

  return (
    <RadioPrimitive.Root
      value={value}
      onValueChange={onValueChange}
      aria-label={ariaLabel}
      {...(disabled !== undefined ? { disabled } : {})}
      className={cn(
        "flex gap-3",
        orientation === "vertical" ? "flex-col" : "flex-row flex-wrap items-center"
      )}
    >
      {options.map((opt, idx) => {
        const itemId = `${baseId}-${idx}`;
        return (
          <div key={opt.value} className="flex items-start gap-2.5">
            <RadioPrimitive.Item
              id={itemId}
              value={opt.value}
              {...(opt.disabled !== undefined ? { disabled: opt.disabled } : {})}
              className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-neutral-400 bg-background transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-primary"
            >
              <RadioPrimitive.Indicator className="flex items-center justify-center">
                <span className="h-2 w-2 rounded-full bg-primary" />
              </RadioPrimitive.Indicator>
            </RadioPrimitive.Item>
            <div className="space-y-0.5 leading-snug">
              <label
                htmlFor={itemId}
                className="cursor-pointer select-none text-sm font-medium text-foreground"
              >
                {opt.label}
              </label>
              {opt.description && (
                <p className="text-xs text-muted-foreground">{opt.description}</p>
              )}
            </div>
          </div>
        );
      })}
    </RadioPrimitive.Root>
  );
}

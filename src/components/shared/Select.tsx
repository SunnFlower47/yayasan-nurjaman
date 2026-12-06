"use client";

import React, { useId } from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/class-names";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean | undefined;
}

export interface SelectProps {
  options: SelectOption[];
  value?: string | undefined;
  onValueChange: (value: string) => void;
  placeholder?: string | undefined;
  label?: string | undefined;
  error?: string | undefined;
  helperText?: string | undefined;
  disabled?: boolean | undefined;
  id?: string | undefined;
  name?: string | undefined;
  ariaLabel?: string | undefined;
}

const EMPTY_SENTINEL = "__EMPTY_VALUE__";

function SelectFeedback({
  error,
  helperText,
}: {
  error?: string | undefined;
  helperText?: string | undefined;
}) {
  if (error)
    return (
      <p role="alert" className="text-xs font-medium text-red-700">
        {error}
      </p>
    );
  if (helperText) return <p className="text-xs text-muted-foreground">{helperText}</p>;
  return null;
}

function SelectOptionList({ options }: { options: SelectOption[] }) {
  return (
    <SelectPrimitive.Viewport>
      {options.map((opt) => {
        const itemVal = opt.value === "" ? EMPTY_SENTINEL : opt.value;
        return (
          <SelectPrimitive.Item
            key={itemVal}
            value={itemVal}
            disabled={opt.disabled === true}
            className="relative flex cursor-pointer select-none items-center rounded-md py-2 pl-8 pr-3 text-sm outline-none data-[disabled]:pointer-events-none data-[highlighted]:bg-primary-50 data-[highlighted]:text-primary-900 data-[disabled]:opacity-50"
          >
            <SelectPrimitive.ItemIndicator className="absolute left-2 inline-flex items-center">
              <Check className="h-3.5 w-3.5 text-primary" strokeWidth={2} />
            </SelectPrimitive.ItemIndicator>
            <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
          </SelectPrimitive.Item>
        );
      })}
    </SelectPrimitive.Viewport>
  );
}

function buildRootProps(props: SelectProps) {
  const normalizedValue = props.value === "" ? EMPTY_SENTINEL : props.value;
  return {
    ...(normalizedValue !== undefined ? { value: normalizedValue } : {}),
    ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
    ...(props.name !== undefined ? { name: props.name } : {}),
  };
}

export function Select(props: SelectProps) {
  const generatedId = useId();
  const id = props.id || generatedId;
  const placeholder = props.placeholder ?? "Pilih opsi...";
  const triggerAria = props.ariaLabel ?? props.label ?? placeholder;
  const ringCls = props.error
    ? "border-danger focus-visible:ring-danger"
    : "border-input focus-visible:ring-ring";

  return (
    <div className="w-full space-y-1.5">
      {props.label && (
        <label htmlFor={id} className="block text-sm font-medium text-neutral-800">
          {props.label}
        </label>
      )}
      <SelectPrimitive.Root
        {...buildRootProps(props)}
        onValueChange={(v) => props.onValueChange(v === EMPTY_SENTINEL ? "" : v)}
      >
        <SelectPrimitive.Trigger
          id={id}
          aria-label={triggerAria}
          aria-invalid={Boolean(props.error) || undefined}
          className={cn(
            "flex h-10 w-full items-center justify-between gap-2 rounded-md border bg-background px-3 text-sm text-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-muted-foreground",
            ringCls
          )}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon asChild>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-muted-foreground"
              strokeWidth={1.75}
            />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={4}
            className="z-50 max-h-64 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg"
          >
            <SelectOptionList options={props.options} />
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      <SelectFeedback error={props.error} helperText={props.helperText} />
    </div>
  );
}

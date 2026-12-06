"use client";

import React from "react";
import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import { cn } from "@/lib/class-names";

export interface DropdownMenuItemDef {
  id: string;
  label: string;
  icon?: React.ReactNode | undefined;
  variant?: "default" | "danger" | undefined;
  disabled?: boolean | undefined;
  separatorBefore?: boolean | undefined;
  onSelect: () => void;
}

export interface DropdownMenuProps {
  trigger: React.ReactNode;
  items: DropdownMenuItemDef[];
  align?: "start" | "center" | "end";
}

export function DropdownMenu({ trigger, items, align = "end" }: DropdownMenuProps) {
  return (
    <DropdownPrimitive.Root>
      <DropdownPrimitive.Trigger asChild>{trigger}</DropdownPrimitive.Trigger>
      <DropdownPrimitive.Portal>
        <DropdownPrimitive.Content
          align={align}
          sideOffset={6}
          className="z-50 min-w-[180px] rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg"
        >
          {items.map((item) => (
            <React.Fragment key={item.id}>
              {item.separatorBefore && (
                <DropdownPrimitive.Separator className="my-1 h-px bg-border" />
              )}
              <DropdownPrimitive.Item
                {...(item.disabled !== undefined ? { disabled: item.disabled } : {})}
                onSelect={() => item.onSelect()}
                className={cn(
                  "flex cursor-pointer select-none items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
                  item.variant === "danger"
                    ? "text-red-700 data-[highlighted]:bg-danger-surface"
                    : "text-foreground data-[highlighted]:bg-primary-50 data-[highlighted]:text-primary-900"
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </DropdownPrimitive.Item>
            </React.Fragment>
          ))}
        </DropdownPrimitive.Content>
      </DropdownPrimitive.Portal>
    </DropdownPrimitive.Root>
  );
}

"use client";

import React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "@/lib/class-names";

export interface TabItemDef {
  value: string;
  label: string;
  badge?: React.ReactNode | undefined;
  disabled?: boolean | undefined;
}

export interface TabsProps {
  items: TabItemDef[];
  value: string;
  onValueChange: (val: string) => void;
  ariaLabel?: string | undefined;
  children: React.ReactNode;
}

export function Tabs({
  items,
  value,
  onValueChange,
  ariaLabel = "Navigasi tab",
  children,
}: TabsProps) {
  return (
    <TabsPrimitive.Root
      value={value}
      onValueChange={onValueChange}
      className="w-full space-y-4"
    >
      <TabsPrimitive.List
        aria-label={ariaLabel}
        className="flex flex-wrap gap-1 border-b border-border"
      >
        {items.map((item) => (
          <TabsPrimitive.Trigger
            key={item.value}
            value={item.value}
            {...(item.disabled !== undefined ? { disabled: item.disabled } : {})}
            className={cn(
              "-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
              "border-transparent text-muted-foreground hover:text-foreground",
              "data-[state=active]:border-primary data-[state=active]:font-semibold data-[state=active]:text-primary-800"
            )}
          >
            <span>{item.label}</span>
            {item.badge}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {children}
    </TabsPrimitive.Root>
  );
}

export function TabPanel({
  value,
  children,
  className,
}: {
  value: string;
  children: React.ReactNode;
  className?: string | undefined;
}) {
  return (
    <TabsPrimitive.Content
      value={value}
      className={cn(
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      {children}
    </TabsPrimitive.Content>
  );
}

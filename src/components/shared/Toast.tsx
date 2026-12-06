"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import * as ToastPrimitive from "@radix-ui/react-toast";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/class-names";

export interface ToastItem {
  id: string;
  title: string;
  description?: string | undefined;
  variant?: "success" | "danger" | "info" | undefined;
}

interface ToastContextValue {
  notify: (item: Omit<ToastItem, "id">) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) return { notify: () => undefined };
  return ctx;
}

const TOAST_STYLE: Record<NonNullable<ToastItem["variant"]>, string> = {
  success: "border-success-border bg-success-surface text-primary-900",
  danger: "border-danger-border bg-danger-surface text-red-900",
  info: "border-info-border bg-info-surface text-sky-900",
};

function renderToastIcon(variant: NonNullable<ToastItem["variant"]>) {
  if (variant === "success")
    return (
      <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-700" aria-hidden="true" />
    );
  if (variant === "danger")
    return <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />;
  return <Info className="h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const notify = useCallback((item: Omit<ToastItem, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setItems((prev) => [...prev.slice(-3), { ...item, id }]);
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      <ToastPrimitive.Provider swipeDirection="right" duration={4500}>
        {children}
        {items.map((item) => {
          const variant = item.variant ?? "info";
          return (
            <ToastPrimitive.Root
              key={item.id}
              open
              onOpenChange={(open) => {
                if (!open) setItems((prev) => prev.filter((x) => x.id !== item.id));
              }}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-3.5 shadow-lg",
                TOAST_STYLE[variant]
              )}
            >
              {renderToastIcon(variant)}
              <div className="flex-1 space-y-0.5">
                <ToastPrimitive.Title className="text-xs font-semibold">
                  {item.title}
                </ToastPrimitive.Title>
                {item.description && (
                  <ToastPrimitive.Description className="text-xs text-neutral-800">
                    {item.description}
                  </ToastPrimitive.Description>
                )}
              </div>
              <ToastPrimitive.Close
                aria-label="Tutup notifikasi"
                className="rounded p-1 text-neutral-600 hover:bg-white/60 hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </ToastPrimitive.Close>
            </ToastPrimitive.Root>
          );
        })}
        <ToastPrimitive.Viewport className="fixed bottom-4 right-4 z-[60] flex max-h-screen w-[calc(100%-2rem)] max-w-sm flex-col gap-2 outline-none" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}

"use client";

import React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Loader2 } from "lucide-react";
import { LottieAsset } from "./LottieAsset";

export interface LoadingActionDialogProps {
  open: boolean;
  title?: string | undefined;
  description?: string | undefined;
}

export function LoadingActionDialog({
  open,
  title = "Sedang Menyiapkan Berkas...",
  description = "Mohon tunggu dan jangan menutup atau memuat ulang halaman ini sampai proses selesai.",
}: LoadingActionDialogProps) {
  return (
    <DialogPrimitive.Root open={open}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="bg-neutral-950/50 fixed inset-0 z-50" />
        <DialogPrimitive.Content
          role="alertdialog"
          aria-modal="true"
          aria-busy="true"
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-lg border border-border bg-card p-6 text-center shadow-lg focus:outline-none"
        >
          <div className="mx-auto mb-3 flex h-24 w-24 items-center justify-center">
            <LottieAsset
              kind="loading"
              className="h-24 w-24"
              fallback={
                <Loader2
                  className="h-10 w-10 animate-spin text-primary"
                  aria-hidden="true"
                />
              }
            />
          </div>
          <DialogPrimitive.Title className="font-serif text-lg font-bold text-foreground">
            {title}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {description}
          </DialogPrimitive.Description>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

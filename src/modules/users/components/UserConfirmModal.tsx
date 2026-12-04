"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/shared/Button";

interface UserConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean | undefined;
  loading?: boolean | undefined;
  onCancel: () => void;
  onConfirm: () => void;
}

export function UserConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  danger = true,
  loading = false,
  onCancel,
  onConfirm,
}: UserConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-action-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
        <div className="mb-3 flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-lg ${
              danger ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-700"
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h2
            id="confirm-action-title"
            className="text-base font-semibold text-stone-900"
          >
            {title}
          </h2>
        </div>
        <p className="mb-5 text-sm leading-relaxed text-stone-600">{description}</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
            Batal
          </Button>
          <Button
            type="button"
            variant={danger ? "danger" : "primary"}
            isLoading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

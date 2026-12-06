"use client";

import React from "react";
import { ConfirmDialog } from "@/components/shared";

interface UserConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  targetName?: string | undefined;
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
  targetName,
  danger = true,
  loading = false,
  onCancel,
  onConfirm,
}: UserConfirmModalProps) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
      title={title}
      targetName={targetName ?? title}
      description={description}
      confirmLabel={confirmLabel}
      variant={danger ? "danger" : "default"}
      isLoading={loading}
      onConfirm={onConfirm}
    />
  );
}

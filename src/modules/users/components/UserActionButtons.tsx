"use client";

import React from "react";
import { KeyRound, LogOut, ShieldOff, UserX } from "lucide-react";
import { Button } from "@/components/shared/Button";

export type SecurityConfirmKind =
  "toggleStatus" | "resetPassword" | "reset2fa" | "revokeAll" | null;

interface UserActionButtonsProps {
  status: "ACTIVE" | "DISABLED";
  isSelf: boolean;
  activeSessionCount: number;
  permissions: {
    canDisable: boolean;
    canResetPassword: boolean;
    canReset2fa: boolean;
    canRevokeSessions: boolean;
  };
  onSelect: (kind: Exclude<SecurityConfirmKind, null>) => void;
}

export function UserActionButtons({
  status,
  isSelf,
  activeSessionCount,
  permissions,
  onSelect,
}: UserActionButtonsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {permissions.canResetPassword && (
        <Button variant="outline" size="sm" onClick={() => onSelect("resetPassword")}>
          <KeyRound className="h-4 w-4" /> Reset Kata Sandi
        </Button>
      )}
      {permissions.canReset2fa && (
        <Button
          variant="outline"
          size="sm"
          disabled={isSelf}
          onClick={() => onSelect("reset2fa")}
        >
          <ShieldOff className="h-4 w-4" /> Reset 2FA
        </Button>
      )}
      {permissions.canDisable && (
        <Button
          variant={status === "ACTIVE" ? "danger" : "secondary"}
          size="sm"
          disabled={isSelf && status === "ACTIVE"}
          onClick={() => onSelect("toggleStatus")}
        >
          <UserX className="h-4 w-4" />{" "}
          {status === "ACTIVE" ? "Nonaktifkan Akun" : "Aktifkan Akun"}
        </Button>
      )}
      {permissions.canRevokeSessions && activeSessionCount > 0 && (
        <Button variant="outline" size="sm" onClick={() => onSelect("revokeAll")}>
          <LogOut className="h-4 w-4" /> Cabut Semua Sesi ({activeSessionCount})
        </Button>
      )}
    </div>
  );
}

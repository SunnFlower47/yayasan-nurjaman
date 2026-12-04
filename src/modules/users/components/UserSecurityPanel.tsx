"use client";

import React, { useState } from "react";
import { Alert } from "@/components/shared/Alert";
import { toggleUserStatusAction } from "../actions/user-mutations.action";
import {
  resetUserPasswordAction,
  resetUserTwoFactorAction,
  revokeAllUserSessionsAction,
  revokeUserSessionAction,
} from "../actions/user-security.action";
import type { UserDetailRecord } from "../types";
import { UserConfirmModal } from "./UserConfirmModal";
import { UserSessionsTable } from "./UserSessionsTable";
import { UserActionButtons, type SecurityConfirmKind } from "./UserActionButtons";

interface UserSecurityPanelProps {
  user: UserDetailRecord;
  isSelf: boolean;
  permissions: {
    canDisable: boolean;
    canResetPassword: boolean;
    canReset2fa: boolean;
    canRevokeSessions: boolean;
  };
  onRefresh: () => void;
  onTempPassword: (tempPassword: string) => void;
  onRequireReauth: (retry: () => Promise<void>) => void;
}

type ConfirmOutcome = {
  requiresReauth?: boolean | undefined;
  error?: string | undefined;
  tempPassword?: string | undefined;
  successMessage?: string | undefined;
};

const CONFIRM_TEXT_BUILDERS: Record<
  Exclude<SecurityConfirmKind, null>,
  (u: UserDetailRecord) => string
> = {
  toggleStatus: (u) =>
    `Apakah Anda yakin ingin ${u.status === "ACTIVE" ? "menonaktifkan" : "mengaktifkan kembali"} akun @${u.username}?`,
  resetPassword: (u) =>
    `Buat kata sandi sementara baru untuk @${u.username}? Seluruh sesi login pengguna akan dicabut.`,
  reset2fa: (u) =>
    `Hapus kredensial 2FA dan kode pemulihan milik @${u.username}? Pengguna wajib mendaftarkan ulang 2FA setelah login.`,
  revokeAll: (u) => `Cabut seluruh sesi login aktif milik @${u.username}?`,
};

const CONFIRM_EXECUTORS: Record<
  Exclude<SecurityConfirmKind, null>,
  (u: UserDetailRecord) => Promise<ConfirmOutcome>
> = {
  toggleStatus: async (u) => {
    const targetStatus = u.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
    const res = await toggleUserStatusAction({
      userId: u.id,
      version: u.version,
      targetStatus,
    });
    return res.success
      ? { successMessage: `Status akun @${u.username} diubah ke ${targetStatus}.` }
      : {
          requiresReauth: res.requiresReauth,
          error: res.error ?? "Gagal mengubah status.",
        };
  },
  resetPassword: async (u) => {
    const res = await resetUserPasswordAction(u.id);
    return res.success && res.data
      ? { tempPassword: res.data.tempPassword }
      : {
          requiresReauth: res.requiresReauth,
          error: res.error ?? "Gagal mereset kata sandi.",
        };
  },
  reset2fa: async (u) => {
    const res = await resetUserTwoFactorAction(u.id);
    return res.success
      ? { successMessage: `2FA akun @${u.username} direset dan seluruh sesi dicabut.` }
      : { requiresReauth: res.requiresReauth, error: res.error ?? "Gagal mereset 2FA." };
  },
  revokeAll: async (u) => {
    const res = await revokeAllUserSessionsAction(u.id);
    return res.success
      ? { successMessage: `${res.data?.count ?? 0} sesi aktif telah dicabut.` }
      : { error: res.error ?? "Gagal mencabut sesi." };
  },
};

export function UserSecurityPanel({
  user,
  isSelf,
  permissions,
  onRefresh,
  onTempPassword,
  onRequireReauth,
}: UserSecurityPanelProps) {
  const [confirmKind, setConfirmKind] = useState<SecurityConfirmKind>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "danger";
    text: string;
  } | null>(null);

  async function executeConfirmed(kind: SecurityConfirmKind): Promise<void> {
    if (!kind) return;
    setBusy(true);
    setFeedback(null);
    try {
      const outcome = await CONFIRM_EXECUTORS[kind](user);
      if (outcome.requiresReauth) {
        onRequireReauth(() => executeConfirmed(kind));
        return;
      }
      if (outcome.error) {
        setFeedback({ variant: "danger", text: outcome.error });
        return;
      }
      if (outcome.tempPassword) onTempPassword(outcome.tempPassword);
      if (outcome.successMessage)
        setFeedback({ variant: "success", text: outcome.successMessage });
      setConfirmKind(null);
      onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleRevokeSingle(sessionId: string) {
    setBusy(true);
    const res = await revokeUserSessionAction({ userId: user.id, sessionId });
    setBusy(false);
    if (!res.success) {
      setFeedback({ variant: "danger", text: res.error ?? "Gagal mencabut sesi." });
      return;
    }
    setFeedback({ variant: "success", text: "Sesi dipilih berhasil dicabut." });
    onRefresh();
  }

  const modalTitle = `Konfirmasi Aksi untuk @${user.username}`;
  const modalDesc = confirmKind ? CONFIRM_TEXT_BUILDERS[confirmKind](user) : "";
  const isDanger = !(confirmKind === "toggleStatus" && user.status === "DISABLED");

  return (
    <div className="space-y-6 rounded-xl border border-stone-200 bg-white p-6">
      <div className="border-b border-stone-100 pb-3">
        <h2 className="text-base font-semibold text-stone-900">
          Keamanan Kredensial &amp; Sesi Aktif
        </h2>
        <p className="text-xs text-stone-500">
          Keterkaitan Data Anggota (member_id):{" "}
          {user.memberId ?? "Belum tertaut (dikelola di Fase 3)"}
        </p>
      </div>

      {feedback && <Alert variant={feedback.variant}>{feedback.text}</Alert>}

      <UserActionButtons
        status={user.status}
        isSelf={isSelf}
        activeSessionCount={user.activeSessions.length}
        permissions={permissions}
        onSelect={(kind) => setConfirmKind(kind)}
      />

      <UserSessionsTable
        sessions={user.activeSessions}
        canRevoke={permissions.canRevokeSessions}
        busy={busy}
        onRevokeSingle={(id) => void handleRevokeSingle(id)}
      />

      <UserConfirmModal
        open={confirmKind !== null}
        title={modalTitle}
        description={modalDesc}
        confirmLabel="Ya, Lanjutkan"
        danger={isDanger}
        loading={busy}
        onCancel={() => setConfirmKind(null)}
        onConfirm={() => void executeConfirmed(confirmKind)}
      />
    </div>
  );
}

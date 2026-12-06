"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Alert, PageHeader, useToast } from "@/components/shared";
import { updateRolePermissionsAction } from "../actions/role-matrix.action";
import type { PermissionCatalogItem, RoleMatrixItem } from "../types";
import { RoleMatrixTable } from "./RoleMatrixTable";
import { ReauthDialog, type ReauthenticateHandler } from "./ReauthDialog";

interface RoleMatrixViewProps {
  roles: RoleMatrixItem[];
  permissions: PermissionCatalogItem[];
  canUpdate: boolean;
  onReauthenticate: ReauthenticateHandler;
}

export function RoleMatrixView({
  roles,
  permissions,
  canUpdate,
  onReauthenticate,
}: RoleMatrixViewProps) {
  const router = useRouter();
  const { notify } = useToast();
  const [drafts, setDrafts] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(roles.map((r) => [r.code, r.permissionCodes]))
  );
  const [dirtyRoles, setDirtyRoles] = useState<Set<string>>(new Set());
  const [savingRole, setSavingRole] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "danger";
    text: string;
  } | null>(null);
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  const groupedModules = useMemo(() => {
    const groups = new Map<string, PermissionCatalogItem[]>();
    for (const p of permissions) {
      const list = groups.get(p.module) ?? [];
      list.push(p);
      groups.set(p.module, list);
    }
    return Array.from(groups.entries());
  }, [permissions]);

  function handleToggle(roleCode: string, permCode: string) {
    if (roleCode === "SUPER_ADMIN") return;
    setDrafts((prev) => {
      const current = prev[roleCode] ?? [];
      const next = current.includes(permCode)
        ? current.filter((c) => c !== permCode)
        : [...current, permCode];
      return { ...prev, [roleCode]: next };
    });
    setDirtyRoles((prev) => new Set(prev).add(roleCode));
  }

  async function saveRole(roleCode: string) {
    setSavingRole(roleCode);
    setFeedback(null);
    try {
      const res = await updateRolePermissionsAction({
        roleCode,
        permissionCodes: drafts[roleCode] ?? [],
      });
      if (res.requiresReauth) {
        setPendingRetry(() => () => saveRole(roleCode));
        return;
      }
      if (!res.success) {
        setFeedback({
          variant: "danger",
          text: res.error || "Gagal menyimpan izin peran.",
        });
        return;
      }
      setDirtyRoles((prev) => {
        const next = new Set(prev);
        next.delete(roleCode);
        return next;
      });
      const msg = `Matriks izin untuk peran ${roleCode} berhasil disimpan.`;
      setFeedback({ variant: "success", text: msg });
      notify({ title: "Matriks Izin Diperbarui", description: msg, variant: "success" });
      router.refresh();
    } finally {
      setSavingRole(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: "Ringkasan", href: "/admin" }, { label: "Peran & Izin" }]}
        title="Peran & Matriks Izin"
        description="Peran sistem bawaan tidak dapat dihapus. Super Admin terkunci penuh; perubahan peran lain memerlukan re-autentikasi 5 menit."
        icon={<ShieldCheck className="h-5 w-5" />}
      />

      {feedback && <Alert variant={feedback.variant}>{feedback.text}</Alert>}

      <RoleMatrixTable
        roles={roles}
        groupedModules={groupedModules}
        drafts={drafts}
        dirtyRoles={dirtyRoles}
        savingRole={savingRole}
        canUpdate={canUpdate}
        onTogglePermission={handleToggle}
        onSaveRole={(code) => void saveRole(code)}
      />

      <ReauthDialog
        open={Boolean(pendingRetry)}
        onClose={() => setPendingRetry(null)}
        onReauthenticate={onReauthenticate}
        onSuccess={async () => {
          const fn = pendingRetry;
          setPendingRetry(null);
          if (fn) await fn();
        }}
      />
    </div>
  );
}

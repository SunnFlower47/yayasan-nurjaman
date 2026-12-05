"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, UserCog } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import type { LinkableMemberOption, RoleMatrixItem, UserDetailRecord } from "../types";
import { UserEditForm } from "./UserEditForm";
import { UserMemberLinkPanel } from "./UserMemberLinkPanel";
import { UserSecurityPanel } from "./UserSecurityPanel";
import { TempPasswordDialog } from "./TempPasswordDialog";
import { ReauthDialog, type ReauthenticateHandler } from "./ReauthDialog";

interface UserDetailViewProps {
  user: UserDetailRecord;
  roles: RoleMatrixItem[];
  availableMembers: LinkableMemberOption[];
  isSelf: boolean;
  permissions: {
    canUpdate: boolean;
    canManageSuperAdmin: boolean;
    canDisable: boolean;
    canResetPassword: boolean;
    canReset2fa: boolean;
    canRevokeSessions: boolean;
  };
  onReauthenticate: ReauthenticateHandler;
}

export function UserDetailView({
  user,
  roles,
  availableMembers,
  isSelf,
  permissions,
  onReauthenticate,
}: UserDetailViewProps) {
  const router = useRouter();
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  return (
    <div className="space-y-6">
      <Link
        href="/admin/pengguna"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Pengguna
      </Link>

      <PageHeader
        title={`${user.name} (@${user.username})`}
        description={`Status: ${user.status === "ACTIVE" ? "Aktif" : "Nonaktif"} · 2FA: ${user.hasTwoFactor ? "Aktif" : "Belum Terdaftar"}`}
        icon={<UserCog className="h-5 w-5" />}
      />

      <UserEditForm
        key={`${user.id}-${user.version}`}
        user={user}
        roles={roles}
        isSelf={isSelf}
        canUpdate={permissions.canUpdate}
        canManageSuperAdmin={permissions.canManageSuperAdmin}
        onSaved={() => router.refresh()}
        onRequireReauth={(retry) => setPendingRetry(() => retry)}
      />

      <UserMemberLinkPanel
        key={`member-link-${user.id}-${user.version}`}
        user={user}
        availableMembers={availableMembers}
        canUpdate={permissions.canUpdate}
        onUpdated={() => router.refresh()}
        onRequireReauth={(retry) => setPendingRetry(() => retry)}
      />

      <UserSecurityPanel
        user={user}
        isSelf={isSelf}
        permissions={permissions}
        onRefresh={() => router.refresh()}
        onTempPassword={(pw) => setTempPassword(pw)}
        onRequireReauth={(retry) => setPendingRetry(() => retry)}
      />

      <TempPasswordDialog
        username={user.username}
        tempPassword={tempPassword}
        onClose={() => setTempPassword(null)}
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

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2, User } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button, getButtonClasses } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  ReauthDialog,
  type ReauthenticateHandler,
} from "@/components/shared/ReauthDialog";
import { useToast } from "@/components/shared/Toast";
import { softDeleteMemberAction } from "../actions/member-mutations.action";
import type { MemberDetailRecord, MemberPositionItem } from "../types";
import { MemberEditForm } from "./MemberEditForm";
import { MemberPhotoCard } from "./MemberPhotoCard";
import { MemberKtaCard } from "./MemberKtaCard";
import { MemberPositionHistoryPanel } from "./MemberPositionHistoryPanel";

interface MemberDetailViewProps {
  member: MemberDetailRecord;
  positions: MemberPositionItem[];
  permissions: {
    canUpdate: boolean;
    canDelete: boolean;
    canViewNik: boolean;
    canManageKta: boolean;
    canUploadMedia: boolean;
    canViewMedia: boolean;
  };
  onReauthenticate: ReauthenticateHandler;
}

export function MemberDetailView({
  member,
  positions,
  permissions,
  onReauthenticate,
}: MemberDetailViewProps) {
  const router = useRouter();
  const { notify } = useToast();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  async function handleConfirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    const res = await softDeleteMemberAction({
      memberId: member.id,
      version: member.version,
    });
    setDeleting(false);
    if (!res.success) {
      setDeleteError(res.error ?? "Gagal menghapus anggota.");
      return;
    }
    notify({
      title: "Anggota Dihapus",
      description: `${member.fullName} ditandai terhapus secara lunak.`,
      variant: "success",
    });
    router.push("/admin/anggota");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[
          { label: "Ringkasan", href: "/admin" },
          { label: "Data Anggota", href: "/admin/anggota" },
          { label: member.fullName },
        ]}
        title={`${member.fullName} (${member.memberNo})`}
        description={`Status: ${member.status} · Akun Terkait: ${member.linkedUsername ? `@${member.linkedUsername}` : "Belum ditautkan"}`}
        icon={<User className="h-5 w-5" aria-hidden="true" />}
        actions={
          <>
            <Link
              href="/admin/anggota"
              className={getButtonClasses({ variant: "outline", size: "sm" })}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Kembali ke Daftar
            </Link>
            {permissions.canDelete && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setConfirmDeleteOpen(true)}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Hapus (Soft Delete)
              </Button>
            )}
          </>
        }
      />

      {deleteError && <Alert variant="danger">{deleteError}</Alert>}

      <MemberEditForm
        key={`${member.id}-${member.version}`}
        member={member}
        canUpdate={permissions.canUpdate}
        canViewNik={permissions.canViewNik}
        onSaved={() => router.refresh()}
        onRequireReauth={(retry) => setPendingRetry(() => retry)}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <MemberPhotoCard
          memberId={member.id}
          version={member.version}
          photoAssetId={member.photoAssetId}
          canUpload={permissions.canUpdate && permissions.canUploadMedia}
          canViewMedia={permissions.canViewMedia}
          onUpdated={() => router.refresh()}
        />
        <MemberKtaCard
          key={`kta-${member.id}-${member.version}`}
          memberId={member.id}
          version={member.version}
          ktaStatus={member.ktaStatus}
          ktaNo={member.ktaNo}
          ktaIssuedOn={member.ktaIssuedOn}
          ktaPhotoAssetId={member.ktaPhotoAssetId}
          canManageKta={permissions.canManageKta}
          canUploadMedia={permissions.canUploadMedia}
          canViewMedia={permissions.canViewMedia}
          onUpdated={() => router.refresh()}
        />
      </div>

      <MemberPositionHistoryPanel
        memberId={member.id}
        history={member.positionHistory}
        positions={positions}
        canUpdate={permissions.canUpdate}
        onUpdated={() => router.refresh()}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Hapus Data Anggota?"
        targetName={`${member.fullName} (${member.memberNo})`}
        description="Data anggota akan ditandai terhapus secara lunak (soft delete) demi menjaga jejak audit sejarah organisasi."
        confirmLabel="Ya, Hapus Data"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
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

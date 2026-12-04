"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2, User } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import {
  ReauthDialog,
  type ReauthenticateHandler,
} from "@/components/shared/ReauthDialog";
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
    router.push("/admin/anggota");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Link
        href="/admin/anggota"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Anggota
      </Link>

      <PageHeader
        title={`${member.fullName} (${member.memberNo})`}
        description={`Status: ${member.status} · Akun Terkait: ${member.linkedUsername ? `@${member.linkedUsername}` : "Belum ditautkan"}`}
        icon={<User className="h-5 w-5" />}
        actions={
          permissions.canDelete ? (
            <Button variant="danger" size="sm" onClick={() => setConfirmDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" /> Hapus (Soft Delete)
            </Button>
          ) : undefined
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
          key={`photo-${member.id}-${member.version}`}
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

      {confirmDeleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
            <h2 className="text-base font-semibold text-stone-900">
              Hapus Data Anggota {member.fullName}?
            </h2>
            <p className="text-sm text-stone-600">
              Data anggota{" "}
              <strong>
                {member.fullName} ({member.memberNo})
              </strong>{" "}
              akan ditandai terhapus secara lunak (soft delete) demi jejak audit sejarah
              organisasi.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setConfirmDeleteOpen(false)}
                disabled={deleting}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                isLoading={deleting}
                onClick={() => void handleConfirmDelete()}
              >
                Ya, Hapus Data
              </Button>
            </div>
          </div>
        </div>
      )}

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

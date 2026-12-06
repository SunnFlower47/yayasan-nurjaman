"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Link2, Unlink } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Select } from "@/components/shared/Select";
import { Alert } from "@/components/shared/Alert";
import { updateUserMemberLinkAction } from "../actions/user-mutations.action";
import type { LinkableMemberOption, UserDetailRecord } from "../types";

interface UserMemberLinkPanelProps {
  user: UserDetailRecord;
  availableMembers: LinkableMemberOption[];
  canUpdate: boolean;
  onUpdated: () => void;
  onRequireReauth: (retry: () => Promise<void>) => void;
}

export function UserMemberLinkPanel({
  user,
  availableMembers,
  canUpdate,
  onUpdated,
  onRequireReauth,
}: UserMemberLinkPanelProps) {
  const [selectedMemberId, setSelectedMemberId] = useState(user.memberId ?? "NONE");
  useEffect(() => {
    setSelectedMemberId(user.memberId ?? "NONE");
  }, [user.memberId]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "danger";
    text: string;
  } | null>(null);

  async function applyLink(targetMemberId: string | null): Promise<void> {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await updateUserMemberLinkAction({
        userId: user.id,
        version: user.version,
        memberId: targetMemberId,
      });
      if (res.requiresReauth) {
        onRequireReauth(() => applyLink(targetMemberId));
        return;
      }
      if (!res.success) {
        setFeedback({
          variant: "danger",
          text: res.error ?? "Gagal memperbarui tautan anggota.",
        });
        return;
      }
      setFeedback({
        variant: "success",
        text: targetMemberId
          ? "Akun pengguna berhasil ditautkan ke data anggota."
          : "Tautan data anggota berhasil dilepaskan.",
      });
      onUpdated();
    } finally {
      setBusy(false);
    }
  }

  const memberOptions = [
    { value: "NONE", label: "-- Belum ditautkan --" },
    ...availableMembers.map((m) => ({
      value: m.id,
      label: `${m.memberNo} — ${m.fullName}`,
    })),
  ];

  const effectiveId = selectedMemberId === "NONE" ? "" : selectedMemberId;

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Tautan Data Anggota (1:1)
          </h2>
          <p className="text-xs text-muted-foreground">
            Satu akun pengguna hanya dapat ditautkan ke satu profil anggota aktif.
          </p>
        </div>
        {user.linkedMember && (
          <Link
            href={`/admin/anggota/${user.linkedMember.id}`}
            className="text-xs font-semibold text-primary-800 hover:underline"
          >
            {user.linkedMember.memberNo} — {user.linkedMember.fullName} →
          </Link>
        )}
      </div>

      {feedback && <Alert variant={feedback.variant}>{feedback.text}</Alert>}

      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[260px] flex-1">
          <Select
            ariaLabel="Pilih anggota untuk ditautkan"
            value={selectedMemberId}
            disabled={!canUpdate || busy}
            onValueChange={setSelectedMemberId}
            options={memberOptions}
          />
        </div>
        {canUpdate && (
          <>
            <Button
              size="sm"
              isLoading={busy}
              disabled={!effectiveId || effectiveId === (user.memberId ?? "")}
              onClick={() => void applyLink(effectiveId || null)}
            >
              <Link2 className="h-4 w-4" aria-hidden="true" /> Tautkan Anggota
            </Button>
            {user.memberId && (
              <Button
                variant="outline"
                size="sm"
                isLoading={busy}
                onClick={() => {
                  setSelectedMemberId("NONE");
                  void applyLink(null);
                }}
              >
                <Unlink className="h-4 w-4" aria-hidden="true" /> Lepas Tautan
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

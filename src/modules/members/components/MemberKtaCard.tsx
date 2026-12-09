"use client";

import React, { useState } from "react";
import { IdCard } from "lucide-react";
import { Alert } from "@/components/shared/Alert";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatIsoDateOnly } from "../lib/date-utils";
import { KTA_STATUS_META } from "../lib/kta-status";
import {
  removeMemberAssetAction,
  updateMemberKtaAction,
  uploadMemberAssetAction,
} from "../actions/member-kta.action";
import type { KtaStatusType } from "../types";
import { KtaFormSection, KtaScanFooter } from "./KtaSections";

interface MemberKtaCardProps {
  memberId: string;
  version: number;
  ktaStatus: KtaStatusType;
  ktaNo: string | null;
  ktaIssuedOn: Date | null;
  ktaPhotoAssetId: string | null;
  canManageKta: boolean;
  canUploadMedia: boolean;
  canViewMedia: boolean;
  onUpdated: () => void;
}

function formatKtaFeedback(res: {
  success: boolean;
  data?: { ktaNo: string | null } | undefined;
  error?: string | undefined;
}): { ok: boolean; msg: string } {
  if (!res.success) {
    return { ok: false, msg: res.error ?? "Gagal memperbarui status KTA." };
  }
  const suffix = res.data?.ktaNo ? ` (${res.data.ktaNo})` : "";
  return { ok: true, msg: `Data status KTA berhasil diperbarui${suffix}.` };
}

export function MemberKtaCard(props: MemberKtaCardProps) {
  const [status, setStatus] = useState<KtaStatusType>(props.ktaStatus);
  const [noValue, setNoValue] = useState(props.ktaNo ?? "");
  const [issuedOn, setIssuedOn] = useState(formatIsoDateOnly(props.ktaIssuedOn));
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  async function submitKta(targetStatus: KtaStatusType, targetDate: string) {
    setBusy(true);
    setFeedback(null);
    const res = await updateMemberKtaAction({
      memberId: props.memberId,
      version: props.version,
      ktaStatus: targetStatus,
      ktaNo: noValue.trim() || null,
      ktaIssuedOn: targetDate.trim() || null,
    });
    setBusy(false);
    if (res.success && res.data) {
      setNoValue(res.data.ktaNo ?? "");
      if (res.data.ktaIssuedOn) setIssuedOn(res.data.ktaIssuedOn);
    }
    setFeedback(formatKtaFeedback(res));
    if (res.success) props.onUpdated();
  }

  async function handleScanUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setFeedback(null);
    const fd = new FormData();
    fd.set("memberId", props.memberId);
    fd.set("version", String(props.version));
    fd.set("target", "KTA_SCAN");
    fd.set("file", file);
    const res = await uploadMemberAssetAction(fd);
    setBusy(false);
    setFeedback({
      ok: res.success,
      msg: res.success
        ? "Pindaian KTA berhasil diunggah secara privat."
        : (res.error ?? "Gagal mengunggah pindaian KTA."),
    });
    if (res.success) props.onUpdated();
  }

  async function handleScanRemove() {
    setBusy(true);
    setFeedback(null);
    const res = await removeMemberAssetAction({
      memberId: props.memberId,
      version: props.version,
      target: "KTA_SCAN",
    });
    setBusy(false);
    setFeedback({
      ok: res.success,
      msg: res.success
        ? "Pindaian KTA dilepas."
        : (res.error ?? "Gagal melepas pindaian."),
    });
    if (res.success) props.onUpdated();
  }

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <IdCard className="h-5 w-5 text-primary-800" aria-hidden="true" />
          <h2 className="text-base font-semibold text-foreground">
            Kartu Tanda Anggota (KTA)
          </h2>
        </div>
        <StatusBadge variant={KTA_STATUS_META[props.ktaStatus].variant}>
          {KTA_STATUS_META[props.ktaStatus].cardBadgeLabel}
        </StatusBadge>
      </div>

      {feedback && (
        <Alert variant={feedback.ok ? "success" : "danger"}>{feedback.msg}</Alert>
      )}

      <KtaFormSection
        status={status}
        noValue={noValue}
        issuedOn={issuedOn}
        ktaStatus={props.ktaStatus}
        canManageKta={props.canManageKta}
        busy={busy}
        onStatus={setStatus}
        onNo={setNoValue}
        onDate={setIssuedOn}
        onQuickTransition={(target) => {
          const effectiveDate =
            target === "ISSUED"
              ? issuedOn.trim() || new Date().toISOString().slice(0, 10)
              : issuedOn;
          setStatus(target);
          if (effectiveDate) setIssuedOn(effectiveDate);
          void submitKta(target, effectiveDate);
        }}
        onSave={() => void submitKta(status, issuedOn)}
      />

      <KtaScanFooter
        ktaPhotoAssetId={props.ktaPhotoAssetId}
        canViewMedia={props.canViewMedia}
        canUpload={props.canManageKta && props.canUploadMedia}
        canManageKta={props.canManageKta}
        busy={busy}
        onUpload={(e) => void handleScanUpload(e)}
        onRemove={() => void handleScanRemove()}
      />
    </div>
  );
}

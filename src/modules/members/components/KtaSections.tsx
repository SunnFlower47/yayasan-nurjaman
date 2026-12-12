"use client";

import React from "react";
import { BadgeCheck, Clock, PackageCheck, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Select } from "@/components/shared/Select";
import { DatePicker } from "@/components/shared/DatePicker";
import { KTA_STATUS_OPTIONS } from "../lib/kta-status";
import type { KtaStatusType } from "../types";

export function KtaFormSection(p: {
  status: KtaStatusType;
  noValue: string;
  issuedOn: string;
  ktaStatus: KtaStatusType;
  canManageKta: boolean;
  busy: boolean;
  onStatus: (v: KtaStatusType) => void;
  onNo: (v: string) => void;
  onDate: (v: string) => void;
  onQuickTransition: (target: KtaStatusType) => void;
  onSave: () => void;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Select
          label="Status KTA"
          ariaLabel="Status KTA"
          disabled={!p.canManageKta || p.busy}
          value={p.status}
          onValueChange={(val) => p.onStatus(val as KtaStatusType)}
          options={KTA_STATUS_OPTIONS}
        />
        <Input
          label="Nomor KTA (Opsional)"
          aria-label="Nomor KTA"
          disabled={!p.canManageKta || p.busy}
          value={p.noValue}
          onChange={(e) => p.onNo(e.target.value)}
          placeholder="Kosongkan untuk nomor otomatis"
          helperText="Kosongkan untuk mengisi otomatis sesuai format di Pengaturan saat selesai/terbit."
        />
        <DatePicker
          label="Tanggal Terbit / Diambil"
          disabled={!p.canManageKta || p.busy}
          value={p.issuedOn}
          onChange={p.onDate}
        />
      </div>

      {p.canManageKta && (
        <div className="flex flex-wrap gap-2">
          {p.ktaStatus === "NOT_ISSUED" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              isLoading={p.busy}
              onClick={() => p.onQuickTransition("IN_PROCESS")}
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              Tandai Sedang Dibuat
            </Button>
          )}
          {(p.ktaStatus === "NOT_ISSUED" || p.ktaStatus === "IN_PROCESS") && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              isLoading={p.busy}
              onClick={() => p.onQuickTransition("READY_PICKUP")}
            >
              <PackageCheck className="h-4 w-4" aria-hidden="true" />
              Selesai (Belum Diambil)
            </Button>
          )}
          {p.ktaStatus !== "ISSUED" && (
            <Button
              type="button"
              size="sm"
              isLoading={p.busy}
              onClick={() => p.onQuickTransition("ISSUED")}
            >
              <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              Tandai KTA Sudah Dibuat
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            isLoading={p.busy}
            onClick={p.onSave}
          >
            Simpan Status KTA
          </Button>
        </div>
      )}
    </>
  );
}

export function KtaScanFooter(p: {
  ktaPhotoAssetId: string | null;
  canViewMedia: boolean;
  canUpload: boolean;
  canManageKta: boolean;
  busy: boolean;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-4 border-t border-border pt-3">
      {p.ktaPhotoAssetId && p.canViewMedia && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/admin/media/${p.ktaPhotoAssetId}`}
          alt="Pindaian KTA anggota"
          className="h-20 w-32 rounded border border-border object-cover"
        />
      )}
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {p.canUpload && (
          <label className="inline-flex cursor-pointer items-center">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="peer sr-only"
              disabled={p.busy}
              onChange={p.onUpload}
            />
            <span className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-neutral-50 peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              {p.ktaPhotoAssetId ? "Ganti Pindaian KTA" : "Unggah Pindaian KTA"}
            </span>
          </label>
        )}
        {p.ktaPhotoAssetId && p.canManageKta && (
          <Button variant="outline" size="sm" disabled={p.busy} onClick={p.onRemove}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Lepas Pindaian
          </Button>
        )}
      </div>
    </div>
  );
}

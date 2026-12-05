"use client";

import React from "react";
import { BadgeCheck, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/shared/Button";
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
  onMarkIssued: () => void;
  onSave: () => void;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-700">Status</label>
          <select
            aria-label="Status KTA"
            disabled={!p.canManageKta || p.busy}
            value={p.status}
            onChange={(e) => p.onStatus(e.target.value as KtaStatusType)}
            className="w-full rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="NOT_ISSUED">Belum Dibuat</option>
            <option value="ISSUED">Sudah Terbit</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-700">
            Nomor KTA (Opsional)
          </label>
          <input
            aria-label="Nomor KTA"
            disabled={!p.canManageKta || p.busy}
            value={p.noValue}
            onChange={(e) => p.onNo(e.target.value)}
            placeholder="Kosongkan untuk nomor otomatis"
            className="w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
          />
          <p className="mt-1 text-[11px] text-stone-500">
            Kosongkan untuk mengisi otomatis sesuai format di menu Pengaturan saat terbit.
          </p>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-700">
            Tanggal Terbit
          </label>
          <input
            type="date"
            aria-label="Tanggal terbit KTA"
            disabled={!p.canManageKta || p.busy}
            value={p.issuedOn}
            onChange={(e) => p.onDate(e.target.value)}
            className="w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      {p.canManageKta && (
        <div className="flex flex-wrap gap-2">
          {p.ktaStatus !== "ISSUED" && (
            <Button type="button" size="sm" isLoading={p.busy} onClick={p.onMarkIssued}>
              <BadgeCheck className="h-4 w-4" /> Tandai KTA Sudah Dibuat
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
    <div className="flex flex-wrap items-center gap-4 border-t border-stone-100 pt-3">
      {p.ktaPhotoAssetId && p.canViewMedia && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/admin/media/${p.ktaPhotoAssetId}`}
          alt="Pindaian KTA anggota"
          className="h-20 w-32 rounded border border-stone-200 object-cover"
        />
      )}
      <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600">
        {p.canUpload && (
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 font-semibold text-stone-700 hover:bg-stone-50">
            <Upload className="h-3.5 w-3.5" />
            {p.ktaPhotoAssetId ? "Ganti Pindaian KTA" : "Unggah Pindaian KTA"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={p.busy}
              onChange={p.onUpload}
            />
          </label>
        )}
        {p.ktaPhotoAssetId && p.canManageKta && (
          <Button variant="outline" size="sm" disabled={p.busy} onClick={p.onRemove}>
            <Trash2 className="h-3.5 w-3.5" /> Lepas Pindaian
          </Button>
        )}
      </div>
    </div>
  );
}

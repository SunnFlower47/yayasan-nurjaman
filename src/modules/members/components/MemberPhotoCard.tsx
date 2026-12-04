"use client";

import React, { useState } from "react";
import { Image as ImageIcon, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import {
  removeMemberAssetAction,
  uploadMemberAssetAction,
} from "../actions/member-kta.action";

interface MemberPhotoCardProps {
  memberId: string;
  version: number;
  photoAssetId: string | null;
  canUpload: boolean;
  canViewMedia: boolean;
  onUpdated: () => void;
}

export function MemberPhotoCard({
  memberId,
  version,
  photoAssetId,
  canUpload,
  canViewMedia,
  onUpdated,
}: MemberPhotoCardProps) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setBusy(true);
    setFeedback(null);
    const fd = new FormData();
    fd.set("memberId", memberId);
    fd.set("version", String(version));
    fd.set("target", "PHOTO");
    fd.set("file", file);

    const res = await uploadMemberAssetAction(fd);
    setBusy(false);
    if (!res.success) {
      setFeedback({ ok: false, msg: res.error ?? "Gagal mengunggah foto anggota." });
      return;
    }
    setFeedback({ ok: true, msg: "Foto anggota tersimpan di penyimpanan privat." });
    onUpdated();
  }

  async function handleRemove() {
    setBusy(true);
    setFeedback(null);
    const res = await removeMemberAssetAction({
      memberId,
      version,
      target: "PHOTO",
    });
    setBusy(false);
    if (!res.success) {
      setFeedback({ ok: false, msg: res.error ?? "Gagal menghapus foto." });
      return;
    }
    setFeedback({ ok: true, msg: "Foto anggota dilepas (soft delete)." });
    onUpdated();
  }

  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-stone-900">
            Foto Anggota (Privat)
          </h2>
          <p className="text-xs text-stone-500">
            Disajikan hanya melalui rute otorisasi admin (`/admin/media`).
          </p>
        </div>
        {photoAssetId && canUpload && (
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => void handleRemove()}
          >
            <Trash2 className="h-3.5 w-3.5" /> Lepas Foto
          </Button>
        )}
      </div>

      {feedback && (
        <Alert variant={feedback.ok ? "success" : "danger"}>{feedback.msg}</Alert>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-32 w-24 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
          {photoAssetId && canViewMedia ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/admin/media/${photoAssetId}`}
              alt="Foto anggota privat"
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon className="h-8 w-8 text-stone-300" />
          )}
        </div>

        <div className="space-y-2 text-xs text-stone-600">
          <p>
            Status berkas:{" "}
            <strong>{photoAssetId ? "Tersimpan (PRIVATE)" : "Belum diunggah"}</strong>
          </p>
          {canUpload ? (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50">
              <Upload className="h-3.5 w-3.5" />
              {busy ? "Mengunggah..." : "Unggah / Ganti Foto"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={busy}
                onChange={(e) => void handleUpload(e)}
              />
            </label>
          ) : (
            <p className="text-stone-400">
              Perlu izin `members.update` dan `media.upload` untuk mengubah foto.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

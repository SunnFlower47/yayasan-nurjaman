"use client";

import { useState } from "react";
import Image from "next/image";
import { UploadCloud, AlertCircle } from "lucide-react";

export interface UploadMediaActionResult {
  success: boolean;
  asset?:
    | {
        id: string;
        originalName: string;
        publicUrl?: string | undefined;
        width: number | null;
        height: number | null;
      }
    | undefined;
  error?: string | undefined;
}

interface Props {
  logoAssetId: string | null;
  faviconAssetId: string | null;
  heroAssetId: string | null;
  initialLogoUrl?: string | null | undefined;
  initialFaviconUrl?: string | null | undefined;
  initialHeroUrl?: string | null | undefined;
  onAssetChange: (
    field: "logoAssetId" | "faviconAssetId" | "heroAssetId",
    assetId: string | null,
    url?: string | undefined
  ) => void;
  onUploadMedia?: ((formData: FormData) => Promise<UploadMediaActionResult>) | undefined;
  disabled: boolean;
}

interface MediaCardProps {
  title: string;
  hint: string;
  inputId: string;
  preview: string | null;
  hasAsset: boolean;
  isUploading: boolean;
  disabled: boolean;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  objectFit?: "contain" | "cover";
}

function MediaCard({
  title,
  hint,
  inputId,
  preview,
  hasAsset,
  isUploading,
  disabled,
  onUpload,
  objectFit = "contain",
}: MediaCardProps) {
  const btnText = isUploading
    ? "Mengunggah..."
    : hasAsset
      ? "Ganti Gambar"
      : "Pilih Gambar";

  return (
    <div className="rounded-lg border border-stone-200 bg-stone-50/50 p-4">
      <span className="block text-xs font-semibold uppercase text-stone-700">
        {title}
      </span>
      <p className="mt-0.5 text-xs text-stone-500">{hint}</p>
      <div className="mt-3 flex h-32 items-center justify-center rounded-md border border-dashed border-stone-300 bg-white p-2">
        {preview ? (
          <div className="relative h-full w-full">
            <Image
              src={preview}
              alt={title}
              fill
              unoptimized={preview.startsWith("/uploads/")}
              className={
                objectFit === "cover" ? "rounded-sm object-cover" : "object-contain"
              }
              sizes="160px"
            />
          </div>
        ) : (
          <span className="text-xs text-stone-400">Belum ada gambar</span>
        )}
      </div>
      <label htmlFor={inputId} className="mt-3 block">
        <input
          id={inputId}
          data-testid={inputId}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={disabled || isUploading}
          onChange={onUpload}
          className="hidden"
        />
        <span className="shadow-xs flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50">
          <UploadCloud className="h-3.5 w-3.5" />
          {btnText}
        </span>
      </label>
    </div>
  );
}

export function ProfileMediaTab({
  logoAssetId,
  faviconAssetId,
  heroAssetId,
  initialLogoUrl,
  initialFaviconUrl,
  initialHeroUrl,
  onAssetChange,
  onUploadMedia,
  disabled,
}: Props) {
  const [logoPreview, setLogoPreview] = useState<string | null>(initialLogoUrl ?? null);
  const [faviconPreview, setFaviconPreview] = useState<string | null>(
    initialFaviconUrl ?? null
  );
  const [heroPreview, setHeroPreview] = useState<string | null>(initialHeroUrl ?? null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleUpload = async (
    field: "logoAssetId" | "faviconAssetId" | "heroAssetId",
    e: React.ChangeEvent<HTMLInputElement>,
    setPreview: (url: string | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadMedia) return;

    setUploading(field);
    setUploadError(null);

    try {
      const data = new FormData();
      data.append("file", file);
      data.append("visibility", "PUBLIC");

      const res = await onUploadMedia(data);
      setUploading(null);

      if (res.success && res.asset) {
        onAssetChange(field, res.asset.id, res.asset.publicUrl);
        if (res.asset.publicUrl) setPreview(res.asset.publicUrl);
      } else {
        setUploadError(res.error || "Gagal mengunggah gambar.");
      }
    } catch {
      setUploading(null);
      setUploadError(
        "Ukuran berkas melebihi batas maksimal 5 MB atau permintaan ditolak oleh server."
      );
    }
  };

  return (
    <div className="space-y-6">
      {uploadError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <MediaCard
          inputId="upload-logo"
          title="Logo Resmi Yayasan"
          hint="Format PNG / WebP transparan, maks 5 MB."
          preview={logoPreview}
          hasAsset={Boolean(logoAssetId)}
          isUploading={uploading === "logoAssetId"}
          disabled={disabled || !onUploadMedia}
          onUpload={(e) => handleUpload("logoAssetId", e, setLogoPreview)}
        />
        <MediaCard
          inputId="upload-favicon"
          title="Ikon Tab / Favicon"
          hint="Format PNG persegi 1:1, maks 5 MB."
          preview={faviconPreview}
          hasAsset={Boolean(faviconAssetId)}
          isUploading={uploading === "faviconAssetId"}
          disabled={disabled || !onUploadMedia}
          onUpload={(e) => handleUpload("faviconAssetId", e, setFaviconPreview)}
        />
        <MediaCard
          inputId="upload-hero"
          title="Banner Utama (Hero)"
          hint="Foto lanskap beranda publik, maks 5 MB."
          preview={heroPreview}
          hasAsset={Boolean(heroAssetId)}
          isUploading={uploading === "heroAssetId"}
          disabled={disabled || !onUploadMedia}
          onUpload={(e) => handleUpload("heroAssetId", e, setHeroPreview)}
          objectFit="cover"
        />
      </div>
    </div>
  );
}

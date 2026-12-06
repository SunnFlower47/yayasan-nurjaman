"use client";

import { useState } from "react";
import Image from "next/image";
import { UploadCloud } from "lucide-react";
import { Alert } from "@/components/shared/Alert";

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

function getUploadButtonLabel(isUploading: boolean, hasAsset: boolean): string {
  if (isUploading) return "Mengunggah...";
  return hasAsset ? "Ganti Gambar" : "Pilih Gambar";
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
  const btnText = getUploadButtonLabel(isUploading, hasAsset);
  const fitClass = objectFit === "cover" ? "rounded-sm object-cover" : "object-contain";

  return (
    <div className="bg-neutral-50/70 rounded-lg border border-border p-4">
      <span className="block text-xs font-semibold uppercase tracking-wide text-foreground">
        {title}
      </span>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      <div className="mt-3 flex h-36 items-center justify-center rounded-md border border-dashed border-neutral-300 bg-card p-3">
        {preview ? (
          <div className="relative h-full w-full">
            <Image
              src={preview}
              alt={title}
              fill
              unoptimized={preview.startsWith("/uploads/")}
              className={fitClass}
              sizes="180px"
            />
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">Belum ada gambar</span>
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
          className="peer sr-only"
        />
        <span className="flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-neutral-50 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:cursor-not-allowed peer-disabled:opacity-50">
          <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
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
    <div className="space-y-5">
      {uploadError && (
        <Alert variant="danger" title="Unggah Berkas Ditolak">
          {uploadError}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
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

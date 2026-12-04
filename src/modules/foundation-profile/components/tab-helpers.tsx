"use client";

import type { FoundationProfileWithMedia } from "../types";
import type { UpdateFoundationProfileInput } from "../schemas/profile.schema";
import { ProfileMediaTab, type UploadMediaActionResult } from "./ProfileMediaTab";

export type TabKey = "identitas" | "media" | "legalitas" | "kontak" | "misi" | "sosial";

export const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "identitas", label: "Identitas Yayasan" },
  { key: "media", label: "Aset Logo & Media" },
  { key: "legalitas", label: "Legalitas & Notaris" },
  { key: "kontak", label: "Kontak & Alamat" },
  { key: "misi", label: "Misi Lembaga" },
  { key: "sosial", label: "Media Sosial" },
];

export function getAssetUrl(key: string | undefined): string | null {
  return key ? `/uploads/${encodeURIComponent(key)}` : null;
}

export function toFormData(p: FoundationProfileWithMedia): UpdateFoundationProfileInput {
  return {
    name: p.name,
    shortName: p.shortName,
    tagline: p.tagline,
    description: p.description,
    history: p.history,
    vision: p.vision,
    address: p.address,
    mapUrl: p.mapUrl,
    phone: p.phone,
    email: p.email,
    deedNo: p.deedNo,
    deedDate: p.deedDate ? p.deedDate.toISOString().slice(0, 10) : null,
    decreeNo: p.decreeNo,
    decreeDate: p.decreeDate ? p.decreeDate.toISOString().slice(0, 10) : null,
    letterheadNote: p.letterheadNote,
    logoAssetId: p.logoAssetId,
    faviconAssetId: p.faviconAssetId,
    heroAssetId: p.heroAssetId,
    version: p.version,
  };
}

export function MediaTabPane({
  formData,
  initialProfile,
  onFieldChange,
  onUploadMedia,
  disabled,
}: {
  formData: UpdateFoundationProfileInput;
  initialProfile: FoundationProfileWithMedia;
  onFieldChange: (field: keyof UpdateFoundationProfileInput, value: unknown) => void;
  onUploadMedia?: ((formData: FormData) => Promise<UploadMediaActionResult>) | undefined;
  disabled: boolean;
}) {
  return (
    <ProfileMediaTab
      logoAssetId={formData.logoAssetId ?? null}
      faviconAssetId={formData.faviconAssetId ?? null}
      heroAssetId={formData.heroAssetId ?? null}
      initialLogoUrl={getAssetUrl(initialProfile.logoAsset?.storageKey)}
      initialFaviconUrl={getAssetUrl(initialProfile.faviconAsset?.storageKey)}
      initialHeroUrl={getAssetUrl(initialProfile.heroAsset?.storageKey)}
      onAssetChange={(field, id) => onFieldChange(field, id)}
      onUploadMedia={onUploadMedia}
      disabled={disabled}
    />
  );
}

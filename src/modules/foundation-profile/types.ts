import type { FoundationProfile, MediaAsset } from "@prisma/client";

export type FoundationProfileWithMedia = FoundationProfile & {
  logoAsset: MediaAsset | null;
  faviconAsset: MediaAsset | null;
  heroAsset: MediaAsset | null;
};

export interface ProfileAuditContext {
  ip?: string | undefined;
  userAgent?: string | undefined;
  requestId?: string | undefined;
}

export interface PublicFoundationInfo {
  name: string;
  shortName: string | null;
  tagline: string | null;
  description: string;
  history: string | null;
  vision: string | null;
  address: string;
  mapUrl: string | null;
  phone: string | null;
  email: string | null;
  logoUrl: string | null;
  faviconUrl: string | null;
  heroUrl: string | null;
  missions: Array<{ id: string; text: string; sortOrder: number }>;
  socialLinks: Array<{ id: string; platform: string; url: string; sortOrder: number }>;
}

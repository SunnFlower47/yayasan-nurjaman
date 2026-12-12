import type { Prisma, FoundationMission, FoundationSocialLink } from "@prisma/client";
import { writeAudit } from "@/modules/audit";
import {
  type UpdateFoundationProfileInput,
  updateFoundationProfileSchema,
} from "../schemas/profile.schema";
import {
  type UpdateMissionsInput,
  updateMissionsSchema,
} from "../schemas/mission.schema";
import {
  type UpdateSocialLinksInput,
  updateSocialLinksSchema,
} from "../schemas/social-link.schema";
import {
  foundationProfileRepository,
  FoundationProfileRepository,
} from "../repositories/profile.repository";
import type {
  FoundationProfileWithMedia,
  ProfileAuditContext,
  PublicFoundationInfo,
} from "../types";

function resolveAssetUrl(storageKey: string | undefined): string | null {
  return storageKey ? `/uploads/${encodeURIComponent(storageKey)}` : null;
}

function toNullable<T>(val: T | undefined | null): T | null {
  return val ?? null;
}

function toDateNullable(val: string | null | undefined): Date | null {
  return val ? new Date(val) : null;
}

function toAssetRelation(assetId: string | null | undefined) {
  return assetId ? { connect: { id: assetId } } : { disconnect: true };
}

function mapPublicProfile(
  profile: FoundationProfileWithMedia | null,
  missions: FoundationMission[],
  socials: FoundationSocialLink[]
): PublicFoundationInfo {
  const activeMissions = missions.filter((m) => m.isActive);
  const activeSocials = socials.filter((s) => s.isActive);
  const missionsDto = activeMissions.map((m) => ({
    id: m.id,
    text: m.text,
    sortOrder: m.sortOrder,
  }));
  const socialsDto = activeSocials.map((s) => ({
    id: s.id,
    platform: s.platform,
    url: s.url,
    sortOrder: s.sortOrder,
  }));

  if (!profile) {
    return {
      name: "Yayasan Nurjaman Bongas Purwakarta",
      shortName: null,
      tagline: null,
      description: "Profil Resmi Yayasan Nurjaman Bongas Purwakarta.",
      history: null,
      vision: null,
      address: "Kp. Bongas, Desa Cibatu, Kec. Cibatu, Purwakarta",
      mapUrl: null,
      phone: null,
      email: null,
      logoUrl: null,
      faviconUrl: null,
      heroUrl: null,
      missions: missionsDto,
      socialLinks: socialsDto,
    };
  }

  return {
    name: profile.name,
    shortName: toNullable(profile.shortName),
    tagline: toNullable(profile.tagline),
    description: profile.description,
    history: toNullable(profile.history),
    vision: toNullable(profile.vision),
    address: profile.address,
    mapUrl: toNullable(profile.mapUrl),
    phone: toNullable(profile.phone),
    email: toNullable(profile.email),
    logoUrl: resolveAssetUrl(profile.logoAsset?.storageKey),
    faviconUrl: resolveAssetUrl(profile.faviconAsset?.storageKey),
    heroUrl: resolveAssetUrl(profile.heroAsset?.storageKey),
    missions: missionsDto,
    socialLinks: socialsDto,
  };
}

function buildUpdateData(
  val: UpdateFoundationProfileInput,
  actorId: string
): Prisma.FoundationProfileUpdateInput {
  return {
    name: val.name,
    shortName: toNullable(val.shortName),
    tagline: toNullable(val.tagline),
    description: val.description,
    history: toNullable(val.history),
    vision: toNullable(val.vision),
    address: val.address,
    mapUrl: toNullable(val.mapUrl),
    phone: toNullable(val.phone),
    email: toNullable(val.email),
    deedNo: toNullable(val.deedNo),
    deedDate: toDateNullable(val.deedDate),
    decreeNo: toNullable(val.decreeNo),
    decreeDate: toDateNullable(val.decreeDate),
    letterheadNote: toNullable(val.letterheadNote),
    logoAsset: toAssetRelation(val.logoAssetId),
    faviconAsset: toAssetRelation(val.faviconAssetId),
    heroAsset: toAssetRelation(val.heroAssetId),
    updater: { connect: { id: actorId } },
  };
}

export class FoundationProfileService {
  constructor(
    private readonly repository: FoundationProfileRepository = foundationProfileRepository
  ) {}

  async getProfile(): Promise<FoundationProfileWithMedia | null> {
    return this.repository.getProfile();
  }

  async getMissions(): Promise<FoundationMission[]> {
    return this.repository.getMissions();
  }

  async getSocialLinks(): Promise<FoundationSocialLink[]> {
    return this.repository.getSocialLinks();
  }

  async getPublicProfileInfo(): Promise<PublicFoundationInfo> {
    const [profile, missions, socials] = await Promise.all([
      this.repository.getProfile(),
      this.repository.getMissions(),
      this.repository.getSocialLinks(),
    ]);
    return mapPublicProfile(profile, missions, socials);
  }

  async getBrandingInfo(): Promise<{ name: string; logoUrl: string | null }> {
    const row = await this.repository.getBrandingRecord();
    if (!row) {
      return { name: "Yayasan Nurjaman Bongas Purwakarta", logoUrl: null };
    }
    return {
      name: row.name,
      logoUrl: resolveAssetUrl(row.logoStorageKey ?? undefined),
    };
  }

  async updateProfile(
    input: UpdateFoundationProfileInput,
    actor: { id: string; username: string },
    context?: ProfileAuditContext
  ): Promise<FoundationProfileWithMedia> {
    const validated = updateFoundationProfileSchema.parse(input);
    const existing = await this.repository.getProfile();

    if (!existing) {
      throw new Error("Profil yayasan belum diinisialisasi dalam basis data.");
    }

    const updateData = buildUpdateData(validated, actor.id);
    const updated = await this.repository.updateProfile(updateData, validated.version);

    await writeAudit({
      actorUserId: actor.id,
      action: "profile.update",
      entityType: "foundation_profile",
      entityId: "1",
      before: {
        name: existing.name,
        version: existing.version,
        description: existing.description,
      },
      after: {
        name: updated.name,
        version: updated.version,
        description: updated.description,
      },
      ip: context?.ip,
      userAgent: context?.userAgent,
      requestId: context?.requestId,
    });

    return updated;
  }

  async manageMissions(
    input: UpdateMissionsInput,
    actor: { id: string; username: string },
    context?: ProfileAuditContext
  ) {
    const validated = updateMissionsSchema.parse(input);
    const updated = await this.repository.syncMissions(validated.missions);

    await writeAudit({
      actorUserId: actor.id,
      action: "profile.update_missions",
      entityType: "foundation_missions",
      entityId: "all",
      after: { count: updated.length },
      ip: context?.ip,
      userAgent: context?.userAgent,
      requestId: context?.requestId,
    });

    return updated;
  }

  async manageSocialLinks(
    input: UpdateSocialLinksInput,
    actor: { id: string; username: string },
    context?: ProfileAuditContext
  ) {
    const validated = updateSocialLinksSchema.parse(input);
    const updated = await this.repository.syncSocialLinks(validated.socialLinks);

    await writeAudit({
      actorUserId: actor.id,
      action: "profile.update_social_links",
      entityType: "foundation_social_links",
      entityId: "all",
      after: { count: updated.length },
      ip: context?.ip,
      userAgent: context?.userAgent,
      requestId: context?.requestId,
    });

    return updated;
  }
}

export const foundationProfileService = new FoundationProfileService();

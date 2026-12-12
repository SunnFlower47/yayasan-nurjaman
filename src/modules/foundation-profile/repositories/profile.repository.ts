import { getPrismaClient } from "@/lib/db";
import type { Prisma, FoundationMission, FoundationSocialLink } from "@prisma/client";
import type { FoundationProfileWithMedia } from "../types";

export class OptimisticConcurrencyError extends Error {
  constructor(
    message = "Data profil telah diperbarui oleh pengguna lain. Silakan muat ulang halaman."
  ) {
    super(message);
    this.name = "OptimisticConcurrencyError";
  }
}

export class FoundationProfileRepository {
  private get prisma() {
    return getPrismaClient();
  }

  async getProfile(): Promise<FoundationProfileWithMedia | null> {
    return this.prisma.foundationProfile.findUnique({
      where: { id: 1 },
      include: {
        logoAsset: true,
        faviconAsset: true,
        heroAsset: true,
      },
    });
  }

  async getBrandingRecord(): Promise<{
    name: string;
    logoStorageKey: string | null;
  } | null> {
    const row = await this.prisma.foundationProfile.findUnique({
      where: { id: 1 },
      select: {
        name: true,
        logoAsset: { select: { storageKey: true } },
      },
    });
    if (!row) return null;
    return {
      name: row.name,
      logoStorageKey: row.logoAsset?.storageKey ?? null,
    };
  }

  async updateProfile(
    data: Prisma.FoundationProfileUpdateInput,
    expectedVersion: number
  ): Promise<FoundationProfileWithMedia> {
    try {
      const updated = await this.prisma.foundationProfile.update({
        where: { id: 1, version: expectedVersion },
        data: {
          ...data,
          version: { increment: 1 },
        },
        include: {
          logoAsset: true,
          faviconAsset: true,
          heroAsset: true,
        },
      });
      return updated;
    } catch (err: unknown) {
      if ((err as { code?: string }).code === "P2025") {
        throw new OptimisticConcurrencyError();
      }
      throw err;
    }
  }

  async getMissions(): Promise<FoundationMission[]> {
    return this.prisma.foundationMission.findMany({
      orderBy: { sortOrder: "asc" },
    });
  }

  async syncMissions(
    missions: Array<{
      id?: string | undefined;
      text: string;
      sortOrder: number;
      isActive: boolean;
    }>
  ): Promise<FoundationMission[]> {
    return this.prisma.$transaction(async (tx) => {
      const incomingIds = missions.filter((m) => m.id).map((m) => m.id as string);
      await tx.foundationMission.deleteMany({
        where: { id: { notIn: incomingIds } },
      });

      for (const m of missions) {
        if (m.id) {
          await tx.foundationMission.update({
            where: { id: m.id },
            data: { text: m.text, sortOrder: m.sortOrder, isActive: m.isActive },
          });
        } else {
          await tx.foundationMission.create({
            data: { text: m.text, sortOrder: m.sortOrder, isActive: m.isActive },
          });
        }
      }

      return tx.foundationMission.findMany({ orderBy: { sortOrder: "asc" } });
    });
  }

  async getSocialLinks(): Promise<FoundationSocialLink[]> {
    return this.prisma.foundationSocialLink.findMany({
      orderBy: { sortOrder: "asc" },
    });
  }

  async syncSocialLinks(
    links: Array<{
      id?: string | undefined;
      platform: string;
      url: string;
      sortOrder: number;
      isActive: boolean;
    }>
  ): Promise<FoundationSocialLink[]> {
    return this.prisma.$transaction(async (tx) => {
      const incomingIds = links.filter((l) => l.id).map((l) => l.id as string);
      await tx.foundationSocialLink.deleteMany({
        where: { id: { notIn: incomingIds } },
      });

      for (const l of links) {
        if (l.id) {
          await tx.foundationSocialLink.update({
            where: { id: l.id },
            data: {
              platform: l.platform,
              url: l.url,
              sortOrder: l.sortOrder,
              isActive: l.isActive,
            },
          });
        } else {
          await tx.foundationSocialLink.create({
            data: {
              platform: l.platform,
              url: l.url,
              sortOrder: l.sortOrder,
              isActive: l.isActive,
            },
          });
        }
      }

      return tx.foundationSocialLink.findMany({ orderBy: { sortOrder: "asc" } });
    });
  }
}

export const foundationProfileRepository = new FoundationProfileRepository();

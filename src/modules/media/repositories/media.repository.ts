import { getPrismaClient } from "@/lib/db";
import type { MediaAsset, Prisma } from "@prisma/client";

export class MediaRepository {
  private get prisma() {
    return getPrismaClient();
  }

  async create(data: Prisma.MediaAssetCreateInput): Promise<MediaAsset> {
    return this.prisma.mediaAsset.create({ data });
  }

  async findById(id: string): Promise<MediaAsset | null> {
    return this.prisma.mediaAsset.findFirst({
      where: { id, deletedAt: null },
    });
  }

  async findBySha256(sha256: string): Promise<MediaAsset | null> {
    return this.prisma.mediaAsset.findFirst({
      where: { sha256, deletedAt: null },
    });
  }

  async findByStorageKey(storageKey: string): Promise<MediaAsset | null> {
    return this.prisma.mediaAsset.findFirst({
      where: { storageKey, deletedAt: null },
    });
  }

  async softDelete(id: string): Promise<MediaAsset> {
    return this.prisma.mediaAsset.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async list(params?: {
    visibility?: "PUBLIC" | "PRIVATE";
    limit?: number;
    offset?: number;
  }): Promise<{ items: MediaAsset[]; total: number }> {
    const where: Prisma.MediaAssetWhereInput = {
      deletedAt: null,
      ...(params?.visibility ? { visibility: params.visibility } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.mediaAsset.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: params?.limit ?? 20,
        skip: params?.offset ?? 0,
      }),
      this.prisma.mediaAsset.count({ where }),
    ]);

    return { items, total };
  }
}

export const mediaRepository = new MediaRepository();

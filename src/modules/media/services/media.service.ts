import crypto from "node:crypto";
import path from "node:path";
import type { MediaAsset } from "@prisma/client";
import { writeAudit } from "@/modules/audit";
import { normalizeIp, rateLimitService } from "@/modules/auth";
import {
  processAndValidateImage,
  UPLOAD_RATE_LIMIT_MAX,
  UPLOAD_RATE_LIMIT_WINDOW_MS,
} from "../helpers/validate-image";
import { LocalStorageProvider } from "../providers/local-storage.provider";
import { mediaRepository, MediaRepository } from "../repositories/media.repository";
import type { StorageProvider, UploadMediaParams } from "../types";

export class MediaService {
  constructor(
    private readonly repository: MediaRepository = mediaRepository,
    private readonly storage: StorageProvider = new LocalStorageProvider()
  ) {}

  async enforceUploadRateLimit(
    actorId: string,
    ip?: string,
    maxAttempts = UPLOAD_RATE_LIMIT_MAX,
    windowMs = UPLOAD_RATE_LIMIT_WINDOW_MS
  ): Promise<void> {
    const userQuota = await rateLimitService.consumeActionQuota(
      `media:upload:user:${actorId}`,
      maxAttempts,
      windowMs
    );
    if (!userQuota.allowed) {
      throw new Error(
        "Terlalu banyak percobaan unggahan berkas. Silakan tunggu beberapa menit sebelum mencoba lagi."
      );
    }

    if (ip) {
      const ipQuota = await rateLimitService.consumeActionQuota(
        `media:upload:ip:${normalizeIp(ip)}`,
        maxAttempts,
        windowMs
      );
      if (!ipQuota.allowed) {
        throw new Error(
          "Batas laju unggahan dari alamat IP Anda tercapai. Silakan tunggu beberapa menit."
        );
      }
    }
  }

  async uploadMedia(
    params: UploadMediaParams
  ): Promise<MediaAsset & { publicUrl?: string }> {
    const processed = await processAndValidateImage(params.fileBuffer);

    const ext =
      processed.mime === "image/png"
        ? ".png"
        : processed.mime === "image/jpeg"
          ? ".jpg"
          : ".webp";
    const storageKey = `${crypto.randomUUID()}${ext}`;

    await this.storage.putObject({
      key: storageKey,
      buffer: processed.buffer,
      mimeType: processed.mime,
      visibility: params.visibility,
    });

    const asset = await this.repository.create({
      storageBackend: "LOCAL",
      storageKey,
      originalName: path.basename(params.originalName).slice(0, 255),
      mime: processed.mime,
      sizeBytes: BigInt(processed.sizeBytes),
      sha256: processed.sha256,
      visibility: params.visibility,
      width: processed.width,
      height: processed.height,
      altText: params.altText ?? null,
      uploader: { connect: { id: params.uploadedBy } },
    });

    await writeAudit({
      actorUserId: params.uploadedBy,
      action: "media.upload",
      entityType: "media_assets",
      entityId: asset.id,
      after: {
        id: asset.id,
        originalName: asset.originalName,
        mime: asset.mime,
        sizeBytes: processed.sizeBytes,
        visibility: asset.visibility,
      },
      ip: params.ip,
      userAgent: params.userAgent,
      requestId: params.requestId,
    });

    const result: MediaAsset & { publicUrl?: string } = { ...asset };
    if (asset.visibility === "PUBLIC") {
      result.publicUrl = this.storage.getPublicUrl(asset.storageKey);
    }

    return result;
  }

  async getMediaById(id: string): Promise<MediaAsset | null> {
    return this.repository.findById(id);
  }

  async getMediaBuffer(asset: MediaAsset): Promise<Buffer> {
    return this.storage.getObject(
      asset.storageKey,
      asset.visibility as "PUBLIC" | "PRIVATE"
    );
  }

  async softDeleteMedia(
    id: string,
    deletedBy: { id: string; username: string },
    context?: { ip?: string; userAgent?: string; requestId?: string }
  ): Promise<MediaAsset> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new Error("Aset media tidak ditemukan atau sudah dihapus.");
    }

    const updated = await this.repository.softDelete(id);

    await writeAudit({
      actorUserId: deletedBy.id,
      action: "media.delete",
      entityType: "media_assets",
      entityId: id,
      before: { id: existing.id, originalName: existing.originalName },
      after: { id: updated.id, deletedAt: updated.deletedAt },
      ip: context?.ip,
      userAgent: context?.userAgent,
      requestId: context?.requestId,
    });

    return updated;
  }
}

export const mediaService = new MediaService();

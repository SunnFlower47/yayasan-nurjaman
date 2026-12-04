"use server";

import { headers } from "next/headers";
import { requirePermission, requireUser } from "@/modules/auth";
import { ForbiddenError } from "@/lib/errors";
import { verifyActionOrigin } from "@/modules/auth/helpers/origin-checker";
import { getClientIp } from "@/modules/auth/helpers/ip";
import { mediaService } from "../services/media.service";
import type { MediaVisibilityType } from "../types";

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

function extractUploadFile(formData: FormData): {
  file: File;
  visibility: MediaVisibilityType;
  altText: string | null;
} | null {
  const file = formData.get("file");
  if (!file || !(file instanceof File) || file.size === 0) {
    return null;
  }
  const visibility = (formData.get("visibility") || "PUBLIC") as MediaVisibilityType;
  const altText = (formData.get("altText") as string) || null;
  return { file, visibility, altText };
}

export async function uploadMediaAction(
  formData: FormData
): Promise<UploadMediaActionResult> {
  const reqHeaders = await headers();

  if (!verifyActionOrigin(reqHeaders)) {
    return { success: false, error: "Permintaan dari asal (origin) tidak sah." };
  }

  const session = await requireUser();
  try {
    await requirePermission("media.upload");
  } catch (err: unknown) {
    if (err instanceof ForbiddenError) {
      return { success: false, error: err.message };
    }
    throw err;
  }

  const extracted = extractUploadFile(formData);
  if (!extracted) {
    return { success: false, error: "Berkas tidak ditemukan atau kosong." };
  }

  try {
    const ip = getClientIp(reqHeaders);
    await mediaService.enforceUploadRateLimit(session.userId, ip);

    const arrayBuffer = await extracted.file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const asset = await mediaService.uploadMedia({
      fileBuffer: buffer,
      originalName: extracted.file.name,
      declaredMime: extracted.file.type,
      visibility: extracted.visibility,
      uploadedBy: session.userId,
      altText: extracted.altText,
      requestId: reqHeaders.get("x-request-id") || undefined,
      ip,
      userAgent: reqHeaders.get("user-agent") || undefined,
    });

    return {
      success: true,
      asset: {
        id: asset.id,
        originalName: asset.originalName,
        ...(asset.publicUrl ? { publicUrl: asset.publicUrl } : {}),
        width: asset.width,
        height: asset.height,
      },
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Terjadi kesalahan saat memproses unggahan.";
    return { success: false, error: message };
  }
}

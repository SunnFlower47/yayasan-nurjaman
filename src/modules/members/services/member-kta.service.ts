import { NotFoundError } from "@/lib/errors";
import { writeAudit } from "@/modules/audit";
import { mediaService } from "@/modules/media";
import { formatIsoDateOnly } from "../lib/member-helpers";
import { memberKtaRepository } from "../repositories/member-kta.repository";
import { memberReadRepository } from "../repositories/member-read.repository";
import type { MemberAssetTarget } from "../schemas/kta-schemas";
import type { KtaStatusType, MemberActorContext } from "../types";

export class MemberKtaService {
  private async safeSoftDeleteAsset(
    assetId: string | null,
    actor: MemberActorContext
  ): Promise<void> {
    if (!assetId) return;
    const ctx = {
      ...(actor.ip ? { ip: actor.ip } : {}),
      ...(actor.userAgent ? { userAgent: actor.userAgent } : {}),
      ...(actor.requestId ? { requestId: actor.requestId } : {}),
    };
    await mediaService.softDeleteMedia(
      assetId,
      { id: actor.actorUserId, username: actor.actorUsername },
      ctx
    );
  }

  async uploadMemberAsset(params: {
    memberId: string;
    version: number;
    target: MemberAssetTarget;
    fileBuffer: Buffer;
    originalName: string;
    declaredMime: string;
    actor: MemberActorContext;
  }): Promise<{ assetId: string }> {
    const existing = await memberReadRepository.findDetailById(params.memberId);
    if (!existing) throw new NotFoundError("Data anggota tidak ditemukan.");

    await mediaService.enforceUploadRateLimit(params.actor.actorUserId, params.actor.ip);

    const altPrefix = params.target === "PHOTO" ? "Foto anggota" : "Pindaian KTA";
    const asset = await mediaService.uploadMedia({
      fileBuffer: params.fileBuffer,
      originalName: params.originalName,
      declaredMime: params.declaredMime,
      visibility: "PRIVATE",
      uploadedBy: params.actor.actorUserId,
      altText: `${altPrefix} ${existing.memberNo}`,
      ip: params.actor.ip,
      userAgent: params.actor.userAgent,
      requestId: params.actor.requestId,
    });

    let previousAssetId: string | null = null;
    try {
      const linked = await memberKtaRepository.updateMediaAssetLink({
        memberId: params.memberId,
        version: params.version,
        target: params.target,
        newAssetId: asset.id,
      });
      previousAssetId = linked.previousAssetId;
    } catch (err: unknown) {
      await this.safeSoftDeleteAsset(asset.id, params.actor);
      throw err;
    }

    if (previousAssetId && previousAssetId !== asset.id) {
      await this.safeSoftDeleteAsset(previousAssetId, params.actor);
    }

    await writeAudit({
      actorUserId: params.actor.actorUserId,
      action: params.target === "PHOTO" ? "members.photo_upload" : "members.kta_upload",
      entityType: "members",
      entityId: params.memberId,
      before: { assetId: previousAssetId },
      after: { assetId: asset.id, visibility: "PRIVATE" },
      ip: params.actor.ip,
      userAgent: params.actor.userAgent,
      requestId: params.actor.requestId,
    });

    return { assetId: asset.id };
  }

  async removeMemberAsset(params: {
    memberId: string;
    version: number;
    target: MemberAssetTarget;
    actor: MemberActorContext;
  }): Promise<void> {
    const { previousAssetId } = await memberKtaRepository.updateMediaAssetLink({
      memberId: params.memberId,
      version: params.version,
      target: params.target,
      newAssetId: null,
    });

    await this.safeSoftDeleteAsset(previousAssetId, params.actor);

    await writeAudit({
      actorUserId: params.actor.actorUserId,
      action: params.target === "PHOTO" ? "members.photo_remove" : "members.kta_remove",
      entityType: "members",
      entityId: params.memberId,
      before: { assetId: previousAssetId },
      after: { assetId: null },
      ip: params.actor.ip,
      userAgent: params.actor.userAgent,
      requestId: params.actor.requestId,
    });
  }

  async updateMemberKta(
    params: {
      memberId: string;
      version: number;
      ktaStatus: KtaStatusType;
      ktaNo: string | null;
      ktaIssuedOn: string | null;
    },
    actor: MemberActorContext
  ): Promise<{ ktaNo: string | null; ktaIssuedOn: string | null }> {
    const existing = await memberReadRepository.findDetailById(params.memberId);
    if (!existing) throw new NotFoundError("Data anggota tidak ditemukan.");

    const saved = await memberKtaRepository.updateKtaMetadata(params);
    const savedIssuedOnStr = formatIsoDateOnly(saved.ktaIssuedOn) || null;

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "members.kta_update",
      entityType: "members",
      entityId: params.memberId,
      before: {
        ktaStatus: existing.ktaStatus,
        ktaNo: existing.ktaNo,
        ktaIssuedOn: formatIsoDateOnly(existing.ktaIssuedOn),
      },
      after: {
        ktaStatus: params.ktaStatus,
        ktaNo: saved.ktaNo,
        ktaIssuedOn: savedIssuedOnStr,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });

    return { ktaNo: saved.ktaNo, ktaIssuedOn: savedIssuedOnStr };
  }
}

export const memberKtaService = new MemberKtaService();

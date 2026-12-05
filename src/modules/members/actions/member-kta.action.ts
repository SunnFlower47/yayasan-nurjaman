"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { MAX_FILE_SIZE_BYTES } from "@/modules/media";
import { guardMemberAction, toMemberErrorResult } from "../lib/action-guard";
import {
  removeMemberAssetSchema,
  updateMemberKtaSchema,
  uploadMemberAssetMetaSchema,
  type MemberAssetTarget,
  type UpdateMemberKtaInput,
} from "../schemas/kta-schemas";
import { memberKtaService } from "../services/member-kta.service";
import type { MemberActorContext, MemberMutationResult } from "../types";

interface ParsedAssetUpload {
  memberId: string;
  version: number;
  target: MemberAssetTarget;
  file: File;
  actor: MemberActorContext;
}

async function validateAssetUploadRequest(
  hdrs: Headers,
  formData: FormData
): Promise<{ ok: true; data: ParsedAssetUpload } | { ok: false; error: string }> {
  const parsedMeta = uploadMemberAssetMetaSchema.safeParse({
    memberId: formData.get("memberId"),
    version: formData.get("version"),
    target: formData.get("target"),
  });
  if (!parsedMeta.success) {
    return {
      ok: false,
      error: parsedMeta.error.issues[0]?.message || "Parameter unggahan tidak valid.",
    };
  }

  const perm = parsedMeta.data.target === "PHOTO" ? "members.update" : "kta.manage";
  const guardPrimary = await guardMemberAction(hdrs, perm);
  if (!guardPrimary.ok) return { ok: false, error: guardPrimary.error };

  const guardUpload = await guardMemberAction(hdrs, "media.upload");
  if (!guardUpload.ok) return { ok: false, error: guardUpload.error };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Pilih berkas gambar terlebih dahulu." };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { ok: false, error: "Ukuran berkas melebihi batas maksimal 5 MB." };
  }

  return { ok: true, data: { ...parsedMeta.data, file, actor: guardPrimary.actor } };
}

export async function uploadMemberAssetAction(
  formData: FormData
): Promise<MemberMutationResult<{ assetId: string }>> {
  const validated = await validateAssetUploadRequest(await headers(), formData);
  if (!validated.ok) return { success: false, error: validated.error };

  const { memberId, version, target, file, actor } = validated.data;
  try {
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const data = await memberKtaService.uploadMemberAsset({
      memberId,
      version,
      target,
      fileBuffer,
      originalName: file.name || "anggota.png",
      declaredMime: file.type || "application/octet-stream",
      actor,
    });
    revalidatePath("/admin/anggota");
    revalidatePath(`/admin/anggota/${memberId}`);
    return { success: true, data };
  } catch (err: unknown) {
    return toMemberErrorResult(err, "Gagal mengunggah berkas gambar anggota.");
  }
}

export async function removeMemberAssetAction(input: {
  memberId: string;
  version: number;
  target: MemberAssetTarget;
}): Promise<MemberMutationResult> {
  const hdrs = await headers();
  const parsed = removeMemberAssetSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Permintaan hapus gambar tidak valid." };
  }

  const perm = parsed.data.target === "PHOTO" ? "members.update" : "kta.manage";
  const guard = await guardMemberAction(hdrs, perm);
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    await memberKtaService.removeMemberAsset({
      ...parsed.data,
      actor: guard.actor,
    });
    revalidatePath("/admin/anggota");
    revalidatePath(`/admin/anggota/${parsed.data.memberId}`);
    return { success: true };
  } catch (err: unknown) {
    return toMemberErrorResult(err, "Gagal menghapus gambar anggota.");
  }
}

export async function updateMemberKtaAction(
  input: UpdateMemberKtaInput
): Promise<MemberMutationResult<{ ktaNo: string | null; ktaIssuedOn: string | null }>> {
  const guard = await guardMemberAction(await headers(), "kta.manage");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = updateMemberKtaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Data status KTA tidak valid.",
    };
  }

  try {
    const data = await memberKtaService.updateMemberKta(parsed.data, guard.actor);
    revalidatePath("/admin/anggota");
    revalidatePath(`/admin/anggota/${parsed.data.memberId}`);
    return { success: true, data };
  } catch (err: unknown) {
    return toMemberErrorResult(err, "Gagal memperbarui data KTA anggota.");
  }
}

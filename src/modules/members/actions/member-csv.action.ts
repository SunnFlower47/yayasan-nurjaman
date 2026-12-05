"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { guardMemberAction, toMemberErrorResult } from "../lib/action-guard";
import { MAX_IMPORT_CSV_BYTES } from "../lib/csv";
import { memberCsvService } from "../services/member-csv.service";
import type {
  CsvImportPreviewResult,
  ExecutedImportResult,
  MemberMutationResult,
} from "../types";

function extractCsvFile(
  formData: FormData
): { ok: true; file: File } | { ok: false; error: string } {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Pilih berkas CSV terlebih dahulu." };
  }
  if (file.size > MAX_IMPORT_CSV_BYTES) {
    return { ok: false, error: "Ukuran berkas CSV maksimal 5 MB." };
  }
  const lower = file.name.toLowerCase();
  if (
    !lower.endsWith(".csv") &&
    !file.type.includes("csv") &&
    file.type !== "text/plain"
  ) {
    return { ok: false, error: "Hanya berkas CSV (.csv) yang diperbolehkan." };
  }
  return { ok: true, file };
}

export async function previewMemberCsvAction(
  formData: FormData
): Promise<MemberMutationResult<CsvImportPreviewResult>> {
  const guard = await guardMemberAction(await headers(), "members.import", 5);
  if (!guard.ok) {
    return {
      success: false,
      error: guard.error,
      requiresReauth: guard.requiresReauth,
    };
  }

  const extracted = extractCsvFile(formData);
  if (!extracted.ok) return { success: false, error: extracted.error };

  try {
    const csvText = await extracted.file.text();
    const data = await memberCsvService.previewMemberCsvImport({
      csvText,
      fileName: extracted.file.name,
      actor: guard.actor,
    });
    return { success: true, data };
  } catch (err: unknown) {
    return toMemberErrorResult(err, "Gagal memeriksa isi berkas CSV.");
  }
}

export async function confirmMemberCsvAction(
  formData: FormData
): Promise<MemberMutationResult<ExecutedImportResult>> {
  const guard = await guardMemberAction(await headers(), "members.import", 5);
  if (!guard.ok) {
    return {
      success: false,
      error: guard.error,
      requiresReauth: guard.requiresReauth,
    };
  }

  const extracted = extractCsvFile(formData);
  if (!extracted.ok) return { success: false, error: extracted.error };

  try {
    const csvText = await extracted.file.text();
    const data = await memberCsvService.confirmMemberCsvImport({
      csvText,
      fileName: extracted.file.name,
      actor: guard.actor,
    });
    revalidatePath("/admin/anggota");
    return { success: true, data };
  } catch (err: unknown) {
    return toMemberErrorResult(err, "Gagal mengimpor data anggota.");
  }
}

export async function checkExportNikReauthAction(): Promise<MemberMutationResult> {
  const guard = await guardMemberAction(await headers(), "members.view_nik", 5);
  if (!guard.ok) {
    return {
      success: false,
      error: guard.error,
      requiresReauth: guard.requiresReauth,
    };
  }
  return { success: true };
}

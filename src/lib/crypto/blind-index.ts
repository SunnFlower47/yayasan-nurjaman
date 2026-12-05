import { createHmac } from "node:crypto";
import { env } from "@/lib/env";
import { decryptColumn, encryptColumn } from "./column";

const NIK_REGEX = /^\d{16}$/;

/**
 * Menormalkan input NIK (hapus spasi/tanda hubung tepi) dan memvalidasi tepat 16 digit.
 */
export function normalizeNik(rawNik: string): string {
  const cleaned = rawNik.replace(/[\s-]/g, "").trim();
  if (!NIK_REGEX.test(cleaned)) {
    throw new Error("NIK wajib terdiri dari tepat 16 digit angka.");
  }
  return cleaned;
}

/**
 * Menghitung blind index deterministik HMAC-SHA256 menggunakan BLIND_INDEX_SECRET terpisah.
 */
export function computeNikBlindIndex(rawNik: string, customSecret?: string): string {
  const normalized = normalizeNik(rawNik);
  const secret = customSecret ?? env.BLIND_INDEX_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("BLIND_INDEX_SECRET tidak valid atau kurang dari 32 karakter.");
  }
  return createHmac("sha256", secret).update(`nik:v1:${normalized}`).digest("hex");
}

/**
 * Menyamarkan NIK agar UI hanya menampilkan 4 digit terakhir.
 */
export function maskNik(rawNik: string | null | undefined): string | null {
  if (!rawNik) return null;
  const normalized = normalizeNik(rawNik);
  return `${"*".repeat(12)}${normalized.slice(-4)}`;
}

export function encryptNik(rawNik: string, memberId: string): Buffer {
  const normalized = normalizeNik(rawNik);
  return encryptColumn(normalized, {
    table: "members",
    column: "nik_enc",
    rowId: memberId,
  });
}

export function decryptNik(nikEnc: Buffer | Uint8Array, memberId: string): string {
  const buf = Buffer.isBuffer(nikEnc) ? nikEnc : Buffer.from(nikEnc);
  return decryptColumn(buf, {
    table: "members",
    column: "nik_enc",
    rowId: memberId,
  }).toString("utf8");
}

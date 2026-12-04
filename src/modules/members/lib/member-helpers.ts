import { decryptNik, maskNik } from "@/lib/crypto";
import type { MemberSummaryItem } from "../types";

export function safeMaskEncryptedNik(
  nikEnc: Uint8Array | Buffer | null | undefined,
  memberId: string
): string | null {
  if (!nikEnc) return null;
  try {
    const plain = decryptNik(nikEnc, memberId);
    return maskNik(plain);
  } catch {
    return "************";
  }
}

export function parseIsoDateOnly(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function formatIsoDateOnly(date: Date | null | undefined): string {
  if (!date) return "";
  return date.toISOString().slice(0, 10);
}

export function mapMemberToSummary(row: {
  id: string;
  memberNo: string;
  fullName: string;
  gender: "L" | "P" | null;
  nikEnc: Uint8Array | null;
  phone: string | null;
  email: string | null;
  status: "ACTIVE" | "INACTIVE" | "RESIGNED";
  ktaNo: string | null;
  ktaStatus: "NOT_ISSUED" | "ISSUED";
  ktaIssuedOn: Date | null;
  photoAssetId: string | null;
  ktaPhotoAssetId: string | null;
  showPublic: boolean;
  joinedOn: Date;
  leftOn: Date | null;
  version: number;
  positionHistory: Array<{ endDate: Date | null; position: { name: string } }>;
}): MemberSummaryItem {
  const activePositions = row.positionHistory
    .filter((h) => h.endDate === null)
    .map((h) => h.position.name);

  return {
    id: row.id,
    memberNo: row.memberNo,
    fullName: row.fullName,
    gender: row.gender,
    maskedNik: safeMaskEncryptedNik(row.nikEnc, row.id),
    hasNik: Boolean(row.nikEnc),
    phone: row.phone,
    email: row.email,
    status: row.status,
    ktaNo: row.ktaNo,
    ktaStatus: row.ktaStatus,
    ktaIssuedOn: row.ktaIssuedOn,
    photoAssetId: row.photoAssetId,
    ktaPhotoAssetId: row.ktaPhotoAssetId,
    showPublic: row.showPublic,
    joinedOn: row.joinedOn,
    leftOn: row.leftOn,
    version: row.version,
    activePositions,
  };
}

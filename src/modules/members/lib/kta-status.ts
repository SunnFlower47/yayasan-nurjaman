import type { BadgeVariant } from "@/components/shared/StatusBadge";
import type { KtaStatusType } from "../types";

export const KTA_STATUS_META: Record<
  KtaStatusType,
  {
    label: string;
    cardBadgeLabel: string;
    variant: BadgeVariant;
  }
> = {
  NOT_ISSUED: {
    label: "Belum Dibuat",
    cardBadgeLabel: "KTA Belum Dibuat",
    variant: "neutral",
  },
  IN_PROCESS: {
    label: "Sedang Diproses / Dibuat",
    cardBadgeLabel: "KTA Sedang Diproses",
    variant: "warning",
  },
  READY_PICKUP: {
    label: "Selesai (Belum Diambil)",
    cardBadgeLabel: "KTA Selesai (Belum Diambil)",
    variant: "info",
  },
  ISSUED: {
    label: "Sudah Terbit",
    cardBadgeLabel: "KTA Sudah Terbit",
    variant: "success",
  },
};

export const KTA_STATUS_OPTIONS: Array<{ value: KtaStatusType; label: string }> = [
  { value: "NOT_ISSUED", label: KTA_STATUS_META.NOT_ISSUED.label },
  { value: "IN_PROCESS", label: KTA_STATUS_META.IN_PROCESS.label },
  { value: "READY_PICKUP", label: KTA_STATUS_META.READY_PICKUP.label },
  { value: "ISSUED", label: KTA_STATUS_META.ISSUED.label },
];

export function formatKtaTableText(status: KtaStatusType, ktaNo: string | null): string {
  if (status === "ISSUED") return `Terbit (${ktaNo || "-"})`;
  if (status === "READY_PICKUP") {
    return ktaNo ? `Belum Diambil (${ktaNo})` : "Belum Diambil";
  }
  if (status === "IN_PROCESS") {
    return ktaNo ? `Sedang Dibuat (${ktaNo})` : "Sedang Dibuat";
  }
  return "Belum Dibuat";
}

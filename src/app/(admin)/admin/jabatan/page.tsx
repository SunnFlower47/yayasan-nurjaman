import type { Metadata } from "next";
import { requirePermission } from "@/modules/auth";
import { positionService, PositionsManagerView } from "@/modules/members";

export const metadata: Metadata = {
  title: "Master Jabatan | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PositionsPage() {
  await requirePermission("positions.manage", { httpForbidden: true });
  const positions = await positionService.listPositions();
  return <PositionsManagerView positions={positions} />;
}

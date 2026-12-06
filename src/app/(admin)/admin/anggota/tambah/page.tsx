import type { Metadata } from "next";
import { requirePermission } from "@/modules/auth";
import { CreateMemberPageView } from "@/modules/members";

export const metadata: Metadata = {
  title: "Tambah Anggota | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CreateMemberPage() {
  await requirePermission("members.create", { httpForbidden: true });
  return <CreateMemberPageView />;
}

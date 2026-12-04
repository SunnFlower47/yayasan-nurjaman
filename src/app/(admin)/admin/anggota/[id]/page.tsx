import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasPermission, reauthenticateAction, requirePermission } from "@/modules/auth";
import { MemberDetailView, memberService, positionService } from "@/modules/members";

export const metadata: Metadata = {
  title: "Detail Anggota | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function MemberDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePermission("members.view", { httpForbidden: true });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    notFound();
  }

  let member;
  try {
    member = await memberService.getMemberDetail(id);
  } catch {
    notFound();
  }

  const [
    positions,
    canUpdate,
    canDelete,
    canViewNik,
    canManageKta,
    canUploadMedia,
    canViewMedia,
  ] = await Promise.all([
    positionService.listPositions(),
    hasPermission(ctx.sessionWithUser.userId, "members.update"),
    hasPermission(ctx.sessionWithUser.userId, "members.delete"),
    hasPermission(ctx.sessionWithUser.userId, "members.view_nik"),
    hasPermission(ctx.sessionWithUser.userId, "kta.manage"),
    hasPermission(ctx.sessionWithUser.userId, "media.upload"),
    hasPermission(ctx.sessionWithUser.userId, "media.view"),
  ]);

  return (
    <MemberDetailView
      member={member}
      positions={positions}
      permissions={{
        canUpdate,
        canDelete,
        canViewNik,
        canManageKta,
        canUploadMedia,
        canViewMedia,
      }}
      onReauthenticate={reauthenticateAction}
    />
  );
}

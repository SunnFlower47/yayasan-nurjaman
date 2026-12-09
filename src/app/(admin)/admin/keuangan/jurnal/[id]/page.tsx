import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasPermission, reauthenticateAction, requirePermission } from "@/modules/auth";
import { JournalDetailView, journalService } from "@/modules/finance";

export const metadata: Metadata = {
  title: "Detail Jurnal | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function JournalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePermission("finance.view", { httpForbidden: true });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  let entry;
  try {
    entry = await journalService.getEntryDetail(id);
  } catch {
    notFound();
  }

  const [canPost, canVoid] = await Promise.all([
    hasPermission(ctx.sessionWithUser.userId, "journal.post"),
    hasPermission(ctx.sessionWithUser.userId, "journal.void"),
  ]);

  return (
    <JournalDetailView
      entry={entry}
      canPost={canPost}
      canVoid={canVoid}
      onReauthenticate={reauthenticateAction}
    />
  );
}

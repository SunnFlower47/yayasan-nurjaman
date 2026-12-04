import type { Metadata } from "next";
import { requirePermission, requireUser, hasPermission } from "@/modules/auth";
import { uploadMediaAction } from "@/modules/media";
import {
  foundationProfileService,
  ProfileManagementView,
} from "@/modules/foundation-profile";

export const metadata: Metadata = {
  title: "Profil & Pengaturan Kelembagaan | Panel Pengurus",
  description:
    "Kelola profil resmi, legalitas hukum, visi-misi, dan aset media Yayasan Nurjaman Bongas Purwakarta.",
};

export const dynamic = "force-dynamic";

export default async function ProfilYayasanPage() {
  await requirePermission("profile.view", { httpForbidden: true });
  const session = await requireUser();

  const [profile, missions, socialLinks, canUpdate] = await Promise.all([
    foundationProfileService.getProfile(),
    foundationProfileService.getMissions(),
    foundationProfileService.getSocialLinks(),
    hasPermission(session.userId, "profile.update"),
  ]);

  if (!profile) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-900">
        Profil yayasan belum diinisialisasi dalam basis data. Jalankan database seed
        terlebih dahulu.
      </div>
    );
  }

  const initialMissions = missions.map((m) => ({
    id: m.id,
    text: m.text,
    sortOrder: m.sortOrder,
    isActive: m.isActive,
  }));

  const initialSocialLinks = socialLinks.map((s) => ({
    id: s.id,
    platform: s.platform,
    url: s.url,
    sortOrder: s.sortOrder,
    isActive: s.isActive,
  }));

  return (
    <ProfileManagementView
      initialProfile={profile}
      initialMissions={initialMissions}
      initialSocialLinks={initialSocialLinks}
      canUpdate={canUpdate}
      onUploadMedia={uploadMediaAction}
    />
  );
}

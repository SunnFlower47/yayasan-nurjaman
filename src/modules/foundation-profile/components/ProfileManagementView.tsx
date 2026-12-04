"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, AlertCircle, CheckCircle2 } from "lucide-react";
import type { FoundationProfileWithMedia } from "../types";
import type { UpdateFoundationProfileInput } from "../schemas/profile.schema";
import type { MissionItemInput } from "../schemas/mission.schema";
import type { SocialLinkItemInput } from "../schemas/social-link.schema";
import { updateProfileAction } from "../actions/update-profile.action";
import { manageMissionsAction } from "../actions/manage-missions.action";
import { manageSocialLinksAction } from "../actions/manage-social-links.action";
import type { UploadMediaActionResult } from "./ProfileMediaTab";
import { ProfileIdentityTab } from "./ProfileIdentityTab";
import { ProfileLegalTab } from "./ProfileLegalTab";
import { ProfileContactTab } from "./ProfileContactTab";
import { ProfileMissionsTab } from "./ProfileMissionsTab";
import { ProfileSocialsTab } from "./ProfileSocialsTab";
import { TABS, toFormData, MediaTabPane, type TabKey } from "./tab-helpers";

interface TabContentProps {
  tab: TabKey;
  formData: UpdateFoundationProfileInput;
  initialProfile: FoundationProfileWithMedia;
  missions: MissionItemInput[];
  socialLinks: SocialLinkItemInput[];
  canUpdate: boolean;
  saving: boolean;
  onFieldChange: (field: keyof UpdateFoundationProfileInput, value: unknown) => void;
  onMissionsChange: (missions: MissionItemInput[]) => void;
  onSocialsChange: (socials: SocialLinkItemInput[]) => void;
  onUploadMedia?: ((formData: FormData) => Promise<UploadMediaActionResult>) | undefined;
}

function ProfileTabContent({
  tab,
  formData,
  initialProfile,
  missions,
  socialLinks,
  canUpdate,
  saving,
  onFieldChange,
  onMissionsChange,
  onSocialsChange,
  onUploadMedia,
}: TabContentProps) {
  const disabled = !canUpdate || saving;
  switch (tab) {
    case "identitas":
      return (
        <ProfileIdentityTab
          formData={formData}
          onChange={onFieldChange}
          disabled={disabled}
        />
      );
    case "media":
      return (
        <MediaTabPane
          formData={formData}
          initialProfile={initialProfile}
          onFieldChange={onFieldChange}
          onUploadMedia={onUploadMedia}
          disabled={disabled}
        />
      );
    case "legalitas":
      return (
        <ProfileLegalTab
          formData={formData}
          onChange={onFieldChange}
          disabled={disabled}
        />
      );
    case "kontak":
      return (
        <ProfileContactTab
          formData={formData}
          onChange={onFieldChange}
          disabled={disabled}
        />
      );
    case "misi":
      return (
        <ProfileMissionsTab
          missions={missions}
          onChange={onMissionsChange}
          disabled={disabled}
        />
      );
    case "sosial":
      return (
        <ProfileSocialsTab
          socialLinks={socialLinks}
          onChange={onSocialsChange}
          disabled={disabled}
        />
      );
  }
}

interface Props {
  initialProfile: FoundationProfileWithMedia;
  initialMissions: MissionItemInput[];
  initialSocialLinks: SocialLinkItemInput[];
  canUpdate: boolean;
  onUploadMedia?: ((formData: FormData) => Promise<UploadMediaActionResult>) | undefined;
}

export function ProfileManagementView({
  initialProfile,
  initialMissions,
  initialSocialLinks,
  canUpdate,
  onUploadMedia,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("identitas");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [formData, setFormData] = useState<UpdateFoundationProfileInput>(() =>
    toFormData(initialProfile)
  );
  const [missions, setMissions] = useState<MissionItemInput[]>(initialMissions);
  const [socialLinks, setSocialLinks] =
    useState<SocialLinkItemInput[]>(initialSocialLinks);

  const handleFieldChange = (
    field: keyof UpdateFoundationProfileInput,
    value: unknown
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);

    const [profileRes, missionsRes, socialsRes] = await Promise.all([
      updateProfileAction(formData),
      manageMissionsAction({ missions }),
      manageSocialLinksAction({ socialLinks }),
    ]);

    setSaving(false);
    const err = profileRes.error || missionsRes.error || socialsRes.error;
    if (err) {
      setStatus({ type: "error", text: err });
      return;
    }

    const savedProfile = profileRes.profile;
    if (savedProfile) {
      setFormData((prev) => ({ ...prev, version: savedProfile.version }));
    }
    setStatus({
      type: "success",
      text: "Profil yayasan, misi, dan tautan sosial berhasil disimpan!",
    });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-stone-900">
            Profil Yayasan & Identitas Kelembagaan
          </h1>
          <p className="mt-1 text-xs text-stone-500">
            Kelola identitas resmi, legalitas hukum, logo, visi-misi, dan media sosial
            yayasan.
          </p>
        </div>
        {canUpdate && (
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="shadow-xs inline-flex items-center gap-2 rounded-md bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Menyimpan..." : "Simpan Perubahan"}</span>
          </button>
        )}
      </div>

      {status && (
        <div
          role="alert"
          className={`flex items-center gap-2 rounded-md p-3 text-sm ${status.type === "success" ? "border border-emerald-200 bg-emerald-50 text-emerald-900" : "border border-red-200 bg-red-50 text-red-900"}`}
        >
          {status.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{status.text}</span>
        </div>
      )}

      <div className="border-b border-stone-200">
        <nav className="-mb-px flex space-x-6 overflow-x-auto" aria-label="Tabs">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`whitespace-nowrap border-b-2 pb-3 text-xs font-semibold uppercase tracking-wider transition-colors ${tab === t.key ? "border-emerald-700 text-emerald-800" : "border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-700"}`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="shadow-xs rounded-lg border border-stone-200 bg-white p-6">
        <ProfileTabContent
          tab={tab}
          formData={formData}
          initialProfile={initialProfile}
          missions={missions}
          socialLinks={socialLinks}
          canUpdate={canUpdate}
          saving={saving}
          onFieldChange={handleFieldChange}
          onMissionsChange={setMissions}
          onSocialsChange={setSocialLinks}
          onUploadMedia={onUploadMedia}
        />
      </div>
    </div>
  );
}

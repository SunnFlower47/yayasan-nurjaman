"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Save } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { Tabs, TabPanel } from "@/components/shared/Tabs";
import { useToast } from "@/components/shared/Toast";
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
  const { notify } = useToast();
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
      notify({ title: "Gagal menyimpan profil", description: err, variant: "danger" });
      return;
    }

    const savedProfile = profileRes.profile;
    if (savedProfile) {
      setFormData((prev) => ({ ...prev, version: savedProfile.version }));
    }
    const okMsg = "Profil yayasan, misi, dan tautan sosial berhasil disimpan!";
    setStatus({ type: "success", text: okMsg });
    notify({ title: "Perubahan Tersimpan", description: okMsg, variant: "success" });
    router.refresh();
  };

  const tabItems = TABS.map((t) => ({ value: t.key, label: t.label }));

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: "Ringkasan", href: "/admin" }, { label: "Profil Yayasan" }]}
        title="Profil Yayasan & Identitas Kelembagaan"
        description="Kelola identitas resmi, legalitas hukum, logo, visi-misi, dan media sosial yayasan."
        icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
        actions={
          canUpdate ? (
            <Button type="button" onClick={handleSave} isLoading={saving}>
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>Simpan Perubahan</span>
            </Button>
          ) : undefined
        }
      />

      {status && (
        <Alert
          variant={status.type === "success" ? "success" : "danger"}
          title={status.type === "success" ? "Berhasil Disimpan" : "Gagal Menyimpan"}
        >
          {status.text}
        </Alert>
      )}

      <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
        <Tabs
          items={tabItems}
          value={tab}
          onValueChange={(nextVal) => setTab(nextVal as TabKey)}
          ariaLabel="Tab Profil Yayasan"
        >
          {TABS.map((t) => (
            <TabPanel key={t.key} value={t.key} className="pt-2">
              <ProfileTabContent
                tab={t.key}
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
            </TabPanel>
          ))}
        </Tabs>
      </div>
    </div>
  );
}

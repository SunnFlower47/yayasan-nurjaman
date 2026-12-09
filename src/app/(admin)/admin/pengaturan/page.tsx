import type { Metadata } from "next";
import { hasPermission, requirePermission } from "@/modules/auth";
import { settingsService, SystemSettingsView } from "@/modules/settings";

export const metadata: Metadata = {
  title: "Pengaturan Sistem | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const ctx = await requirePermission("settings.view", { httpForbidden: true });
  const [initialKtaFormat, canManage] = await Promise.all([
    settingsService.getKtaFormatSetting(),
    hasPermission(ctx.sessionWithUser.userId, "settings.manage"),
  ]);

  return <SystemSettingsView initialKtaFormat={initialKtaFormat} canManage={canManage} />;
}

import type { Metadata } from "next";
import { requireUser, twoFactorService, SecuritySettingsView } from "@/modules/auth";
import { PageHeader } from "@/components/shared/PageHeader";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Keamanan Akun | Yayasan Nurjaman Bongas Purwakarta",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminKeamananPage() {
  const sessionWithUser = await requireUser();
  const status = await twoFactorService.getStatus(sessionWithUser.userId);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: "Ringkasan", href: "/admin" }, { label: "Keamanan 2FA" }]}
        title="Pengaturan Keamanan Akun"
        description="Kelola status autentikasi dua faktor (2FA TOTP), kode pemulihan cadangan, dan kredensial akses."
        icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
      />

      <SecuritySettingsView
        enrolled={status.enrolled}
        remainingCodes={status.remainingRecoveryCodes}
      />
    </div>
  );
}

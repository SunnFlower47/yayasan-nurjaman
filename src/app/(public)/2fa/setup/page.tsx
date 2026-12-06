import type { Metadata } from "next";
import { AuthShell } from "@/components/layout/AuthShell";
import { requireUser, twoFactorService, TwoFactorSetupForm } from "@/modules/auth";
import { foundationProfileService } from "@/modules/foundation-profile";

export const metadata: Metadata = {
  title: "Penyiapan Autentikasi 2FA | Yayasan Nurjaman Bongas Purwakarta",
  robots: { index: false, follow: false },
};

export default async function TwoFactorSetupPage() {
  const [sessionWithUser, publicInfo] = await Promise.all([
    requireUser({ allowUnverifiedMfa: true, allowMustChangePassword: true }),
    foundationProfileService.getPublicProfileInfo().catch(() => null),
  ]);

  const status = await twoFactorService.getStatus(sessionWithUser.userId);
  const { base32Secret, qrDataUrl } = !status.enrolled
    ? await twoFactorService.initiateSetup(
        sessionWithUser.userId,
        sessionWithUser.user.username
      )
    : { base32Secret: "", qrDataUrl: "" };

  return (
    <AuthShell
      title="Penyiapan 2FA TOTP Wajib"
      subtitle={`Halo, ${sessionWithUser.user.name}. Aktifkan verifikasi dua langkah di aplikasi autentikator untuk melindungi panel yayasan.`}
      foundationName={publicInfo?.name}
      logoUrl={publicInfo?.logoUrl}
    >
      <TwoFactorSetupForm qrDataUrl={qrDataUrl} base32Secret={base32Secret} />
    </AuthShell>
  );
}

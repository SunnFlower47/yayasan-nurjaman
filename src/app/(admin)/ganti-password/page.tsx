import type { Metadata } from "next";
import { AuthShell } from "@/components/layout/AuthShell";
import { requireUser, ChangePasswordForm } from "@/modules/auth";
import { foundationProfileService } from "@/modules/foundation-profile";

export const metadata: Metadata = {
  title: "Ganti Kata Sandi | Yayasan Nurjaman Bongas Purwakarta",
  robots: { index: false, follow: false },
};

export default async function GantiPasswordPage() {
  const [sessionWithUser, publicInfo] = await Promise.all([
    requireUser({ allowMustChangePassword: true, allowUnverifiedMfa: true }),
    foundationProfileService.getPublicProfileInfo().catch(() => null),
  ]);

  const subtitle = sessionWithUser.user.mustChangePassword
    ? `Halo, ${sessionWithUser.user.name}. Demi keamanan, wajib memperbarui kata sandi sementara sebelum mengakses panel.`
    : `Halo, ${sessionWithUser.user.name}. Silakan masukkan kata sandi baru untuk mengamankan akun Anda.`;

  return (
    <AuthShell
      title="Perbarui Kata Sandi"
      subtitle={subtitle}
      foundationName={publicInfo?.name}
      logoUrl={publicInfo?.logoUrl}
    >
      <ChangePasswordForm />
    </AuthShell>
  );
}

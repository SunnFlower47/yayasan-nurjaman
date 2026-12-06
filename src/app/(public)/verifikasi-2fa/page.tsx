import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button, Skeleton } from "@/components/shared";
import { requirePartialSession, TwoFactorVerifyForm, logoutAction } from "@/modules/auth";
import { foundationProfileService } from "@/modules/foundation-profile";

export const metadata: Metadata = {
  title: "Verifikasi Dua Faktor (2FA) | Yayasan Nurjaman Bongas Purwakarta",
  robots: { index: false, follow: false },
};

export default async function Verifikasi2FaPage() {
  const [sessionWithUser, publicInfo] = await Promise.all([
    requirePartialSession(),
    foundationProfileService.getPublicProfileInfo().catch(() => null),
  ]);

  return (
    <AuthShell
      title="Verifikasi Dua Faktor"
      subtitle={`Halo, ${sessionWithUser.user.name}. Masukkan kode 6 digit dari aplikasi autentikator Anda.`}
      foundationName={publicInfo?.name}
      logoUrl={publicInfo?.logoUrl}
      footerAction={
        <form action={logoutAction}>
          <Button type="submit" variant="outline" size="sm">
            Batalkan dan Keluar
          </Button>
        </form>
      }
    >
      <Suspense fallback={<Skeleton className="h-36 w-full" />}>
        <TwoFactorVerifyForm />
      </Suspense>
    </AuthShell>
  );
}

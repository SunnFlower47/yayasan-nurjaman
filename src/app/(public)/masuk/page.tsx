import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout/AuthShell";
import { Skeleton } from "@/components/shared";
import { LoginForm, getCurrentUser, twoFactorService } from "@/modules/auth";
import { foundationProfileService } from "@/modules/foundation-profile";

export const metadata: Metadata = {
  title: "Masuk ke Panel Pengurus | Yayasan Nurjaman Bongas Purwakarta",
  description: "Portal masuk resmi untuk pengurus Yayasan Nurjaman Bongas Purwakarta.",
};

export const dynamic = "force-dynamic";

export default async function MasukPage() {
  const sessionWithUser = await getCurrentUser();
  if (sessionWithUser) {
    if (sessionWithUser.user.mustChangePassword) redirect("/ganti-password");
    if (!sessionWithUser.mfaVerifiedAt) {
      const status = await twoFactorService.getStatus(sessionWithUser.userId);
      redirect(status.enrolled ? "/verifikasi-2fa" : "/2fa/setup");
    }
    redirect("/admin");
  }

  const publicInfo = await foundationProfileService
    .getPublicProfileInfo()
    .catch(() => null);

  return (
    <AuthShell
      title="Masuk Panel Pengurus"
      subtitle="Silakan masuk menggunakan kredensial akun pengurus yayasan yang telah terdaftar."
      foundationName={publicInfo?.name}
      logoUrl={publicInfo?.logoUrl}
    >
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}

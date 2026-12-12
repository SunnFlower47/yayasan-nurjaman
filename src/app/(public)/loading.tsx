import { AuthShell } from "@/components/layout/AuthShell";
import { Skeleton } from "@/components/shared";

export default function PublicAuthLoading() {
  return (
    <AuthShell
      title="Memuat Halaman..."
      subtitle="Mohon tunggu sebentar, sedang menyiapkan sesi keamanan Anda."
    >
      <div className="space-y-4" aria-busy="true" aria-live="polite">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    </AuthShell>
  );
}

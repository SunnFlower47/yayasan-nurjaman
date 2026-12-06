import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { StatusPageCard } from "@/components/shared";

export default function NotFoundPage() {
  return (
    <StatusPageCard
      statusCode="404"
      badgeLabel="Halaman Tidak Ditemukan"
      badgeVariant="warning"
      title="Halaman Tidak Ditemukan"
      description="Alamat halaman yang Anda tuju tidak tersedia atau telah dipindahkan. Silakan kembali ke halaman ringkasan atau beranda portal."
      icon={
        <FileQuestion
          className="h-5 w-5 text-yellow-800"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      }
      secondaryAction={
        <Link
          href="/masuk"
          className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 text-sm font-medium text-foreground hover:bg-neutral-50"
        >
          Ke Halaman Masuk
        </Link>
      }
    />
  );
}

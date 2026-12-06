"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button, StatusPageCard } from "@/components/shared";

export default function GlobalSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Kesalahan segmen aplikasi:", error.digest || error.message);
  }, [error]);

  return (
    <StatusPageCard
      statusCode="500"
      badgeLabel="Gangguan Sistem"
      badgeVariant="danger"
      title="Terjadi Gangguan Sementara"
      description="Permintaan Anda tidak dapat diproses saat ini. Silakan muat ulang halaman atau kembali ke ringkasan panel."
      icon={
        <AlertTriangle
          className="h-5 w-5 text-danger"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      }
      secondaryAction={
        <Button type="button" variant="outline" onClick={() => reset()}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Muat Ulang
        </Button>
      }
    />
  );
}

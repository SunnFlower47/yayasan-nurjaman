import { ShieldAlert } from "lucide-react";
import { StatusPageCard } from "@/components/shared";

export default function ForbiddenPage() {
  return (
    <StatusPageCard
      statusCode="403"
      badgeLabel="Akses Ditolak"
      badgeVariant="danger"
      title="Anda Tidak Memiliki Izin"
      description="Peran akun Anda saat ini tidak memiliki kewenangan untuk membuka halaman ini. Kejadian penolakan akses telah dicatat oleh sistem keamanan yayasan."
      icon={
        <ShieldAlert
          className="h-5 w-5 text-danger"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      }
    />
  );
}

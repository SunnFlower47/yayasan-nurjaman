import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center p-6">
      <div className="max-w-md rounded-xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider text-red-700">
          403 — Akses Ditolak
        </p>
        <h1 className="mt-1 text-xl font-bold text-stone-900">
          Anda Tidak Memiliki Izin
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Peran akun Anda saat ini tidak memiliki kewenangan untuk membuka halaman ini.
          Aktivitas penolakan akses telah dicatat oleh sistem keamanan yayasan.
        </p>
        <div className="mt-6">
          <Link
            href="/admin"
            className="inline-flex items-center justify-center rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            Kembali ke Ringkasan
          </Link>
        </div>
      </div>
    </main>
  );
}

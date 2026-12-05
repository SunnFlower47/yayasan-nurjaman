"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { formatIsoDateOnly } from "../lib/date-utils";
import type { MemberSummaryItem } from "../types";

export function PrintMembersView({
  members,
  printedAt,
}: {
  members: MemberSummaryItem[];
  printedAt: string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link
          href="/admin/anggota"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Anggota
        </Link>
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Cetak Daftar (A4)
        </Button>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-6 print:border-0 print:p-0">
        <div className="mb-4 border-b border-stone-300 pb-3">
          <h1 className="text-lg font-bold text-stone-900">
            Daftar Anggota Yayasan Nurjaman Bongas Purwakarta
          </h1>
          <p className="text-xs text-stone-600">
            Dicetak pada {printedAt} · Total {members.length} anggota · NIK disamarkan
            secara bawaan demi perlindungan data pribadi.
          </p>
        </div>

        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-stone-400 text-stone-700">
              <th className="py-1.5 pr-2">No. Anggota</th>
              <th className="py-1.5 pr-2">Nama Lengkap</th>
              <th className="py-1.5 pr-2">NIK (Tersamar)</th>
              <th className="py-1.5 pr-2">Jabatan Aktif</th>
              <th className="py-1.5 pr-2">KTA</th>
              <th className="py-1.5 pr-2">Bergabung</th>
              <th className="py-1.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="py-1.5 pr-2 font-mono">{m.memberNo}</td>
                <td className="py-1.5 pr-2 font-medium">{m.fullName}</td>
                <td className="py-1.5 pr-2 font-mono">{m.maskedNik ?? "-"}</td>
                <td className="py-1.5 pr-2">
                  {m.activePositions.length > 0 ? m.activePositions.join(", ") : "-"}
                </td>
                <td className="py-1.5 pr-2">
                  {m.ktaStatus === "ISSUED" ? m.ktaNo || "Terbit" : "Belum"}
                </td>
                <td className="py-1.5 pr-2 font-mono">{formatIsoDateOnly(m.joinedOn)}</td>
                <td className="py-1.5">{m.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

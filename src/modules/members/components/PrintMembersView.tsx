"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Printer } from "lucide-react";
import { Button, getButtonClasses } from "@/components/shared/Button";
import { formatIsoDateOnly } from "../lib/date-utils";
import { formatKtaTableText } from "../lib/kta-status";
import type { MemberStatusType, MemberSummaryItem } from "../types";

interface PrintMembersViewProps {
  members: MemberSummaryItem[];
  printedAt: string;
  foundationName?: string | undefined;
  foundationAddress?: string | undefined;
  foundationLogoUrl?: string | null | undefined;
}

const STATUS_LABELS: Record<MemberStatusType, string> = {
  ACTIVE: "Aktif",
  INACTIVE: "Nonaktif",
  RESIGNED: "Mengundurkan Diri",
};

export function PrintMembersView(p: PrintMembersViewProps) {
  const logoSrc = p.foundationLogoUrl || "/brand/logo-yayasan-nurjaman.png";
  const orgName = p.foundationName || "Yayasan Nurjaman Bongas Purwakarta";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          href="/admin/anggota"
          className={getButtonClasses({ variant: "outline", size: "sm" })}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Daftar Anggota
        </Link>
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" aria-hidden="true" />
          Cetak Daftar (A4)
        </Button>
      </div>

      <div className="rounded-lg border border-border bg-white p-6 print:rounded-none print:border-0 print:p-0">
        <header className="mb-5 flex items-center gap-4 border-b-2 border-neutral-900 pb-4">
          <div className="relative h-14 w-14 shrink-0">
            <Image
              src={logoSrc}
              alt={`Logo ${orgName}`}
              fill
              unoptimized={logoSrc.startsWith("/uploads/")}
              className="object-contain"
              sizes="56px"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-lg font-bold uppercase tracking-wide text-neutral-900">
              Daftar Anggota {orgName}
            </h1>
            {p.foundationAddress && (
              <p className="text-xs text-neutral-700">{p.foundationAddress}</p>
            )}
            <p className="mt-1 text-xs font-medium text-neutral-800">
              Daftar Induk Anggota · Dicetak pada{" "}
              <span className="font-mono tabular-nums">{p.printedAt}</span> · Total{" "}
              <span className="tabular-nums">{p.members.length}</span> anggota
            </p>
            <p className="text-[11px] text-neutral-500">
              NIK disamarkan secara bawaan demi perlindungan data pribadi.
            </p>
          </div>
        </header>

        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b-2 border-neutral-800 bg-neutral-50 text-neutral-800 print:bg-transparent">
              <th className="px-2 py-2 font-semibold">No. Anggota</th>
              <th className="px-2 py-2 font-semibold">Nama Lengkap</th>
              <th className="px-2 py-2 font-semibold">NIK (Tersamar)</th>
              <th className="px-2 py-2 font-semibold">Jabatan Aktif</th>
              <th className="px-2 py-2 font-semibold">KTA</th>
              <th className="px-2 py-2 font-semibold">Bergabung</th>
              <th className="px-2 py-2 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-300">
            {p.members.map((m) => (
              <tr key={m.id} className="break-inside-avoid">
                <td className="px-2 py-1.5 font-mono tabular-nums">{m.memberNo}</td>
                <td className="px-2 py-1.5 font-medium text-neutral-900">{m.fullName}</td>
                <td className="px-2 py-1.5 font-mono tabular-nums">
                  {m.maskedNik ?? "-"}
                </td>
                <td className="px-2 py-1.5">
                  {m.activePositions.length > 0 ? m.activePositions.join(", ") : "-"}
                </td>
                <td className="px-2 py-1.5 tabular-nums">
                  {formatKtaTableText(m.ktaStatus, m.ktaNo)}
                </td>
                <td className="px-2 py-1.5 font-mono tabular-nums">
                  {formatIsoDateOnly(m.joinedOn)}
                </td>
                <td className="px-2 py-1.5">{STATUS_LABELS[m.status]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

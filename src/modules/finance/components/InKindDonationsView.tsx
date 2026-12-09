"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert } from "@/components/shared/Alert";
import { formatRupiah } from "@/lib/money";
import { InKindForm } from "./InKindForm";
import type { ChartOfAccountItem, InKindDonationItem, PartyItem } from "../types";

export function InKindDonationsView({
  donations,
  accounts,
  parties,
  canManage,
}: {
  donations: InKindDonationItem[];
  accounts: ChartOfAccountItem[];
  parties: PartyItem[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Donasi Non-Kas (Barang / Jasa)"
        description="Penilaian nilai wajar dan perlakuan pengakuan neraca vs pengungkapan CaLK berlabel PERLU VERIFIKASI AKUNTAN."
      />
      <Alert variant="warning" title="PERLU VERIFIKASI AKUNTAN">
        Hanya donasi dengan nilai wajar yang dapat diukur andal (is_recognized = true)
        membentuk jurnal pengakuan aset &amp; pendapatan; selebihnya dicatat untuk
        pengungkapan CaLK.
      </Alert>
      {msg && <Alert variant={msg.ok ? "success" : "danger"}>{msg.text}</Alert>}

      {canManage && (
        <InKindForm
          accounts={accounts}
          parties={parties}
          onFeedback={setMsg}
          onCreated={() => router.refresh()}
        />
      )}

      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50 text-xs text-stone-600">
            <tr>
              <th className="px-4 py-3">Tanggal</th>
              <th className="px-4 py-3">Deskripsi & Kuantitas</th>
              <th className="px-4 py-3 text-right">Estimasi Wajar</th>
              <th className="px-4 py-3">Pengakuan</th>
              <th className="px-4 py-3">Jurnal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {donations.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3 font-mono text-xs">{d.donationDate}</td>
                <td className="px-4 py-3">
                  <div className="font-medium text-stone-900">{d.description}</div>
                  <div className="text-xs text-stone-500">
                    {d.quantity ? `${d.quantity} ${d.unit ?? ""}` : "-"}{" "}
                    {d.valuationBasis ? `• ${d.valuationBasis}` : ""}
                  </div>
                </td>
                <td className="px-4 py-3 text-right font-mono font-semibold">
                  {formatRupiah(d.estimatedValue)}
                </td>
                <td className="px-4 py-3 text-xs">
                  {d.isRecognized ? "Diakui di Neraca" : "CaLK Saja (Rp 0 Jurnal)"}
                </td>
                <td className="px-4 py-3 text-xs">
                  {d.journalEntryId ? (
                    <Link
                      href={`/admin/keuangan/jurnal/${d.journalEntryId}`}
                      className="font-mono font-semibold text-emerald-700 hover:underline"
                    >
                      {d.journalEntryNo ?? d.journalEntryId}
                    </Link>
                  ) : (
                    "-"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

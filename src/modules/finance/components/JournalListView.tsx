"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookText, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { formatRupiah } from "@/lib/money";
import type { ChartOfAccountItem, JournalEntrySummary } from "../types";
import { CreateManualJournalDialog } from "./CreateManualJournalDialog";

const STATUS_BADGE: Record<JournalEntrySummary["status"], string> = {
  DRAFT: "bg-amber-50 text-amber-800",
  POSTED: "bg-emerald-50 text-emerald-800",
  VOID: "bg-red-50 text-red-700",
};

export function JournalListView({
  entries,
  accounts,
  canCreate,
}: {
  entries: JournalEntrySummary[];
  accounts: ChartOfAccountItem[];
  canCreate: boolean;
}) {
  const router = useRouter();
  const [openCreate, setOpenCreate] = useState(false);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Jurnal Umum"
        description="Pembukuan double-entry berimbang; jurnal POSTED bersifat nirubah (koreksi hanya via pembalik VOID)."
        icon={<BookText className="h-5 w-5" />}
        actions={
          canCreate ? (
            <Button onClick={() => setOpenCreate(true)}>
              <Plus className="h-4 w-4" /> Buat Jurnal Manual (DRAFT)
            </Button>
          ) : undefined
        }
      />

      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
            <tr>
              <th className="px-4 py-2.5">Nomor Jurnal</th>
              <th className="px-4 py-2.5">Tanggal</th>
              <th className="px-4 py-2.5">Sumber</th>
              <th className="px-4 py-2.5">Keterangan</th>
              <th className="px-4 py-2.5 text-right">Total Nominal</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {entries.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-stone-500">
                  Belum ada catatan jurnal pada buku besar.
                </td>
              </tr>
            ) : (
              entries.map((j) => (
                <tr key={j.id}>
                  <td className="px-4 py-2.5 font-mono font-semibold">
                    {j.entryNo ?? "(Draf)"}
                  </td>
                  <td className="px-4 py-2.5 font-mono">{j.entryDate}</td>
                  <td className="px-4 py-2.5 font-mono">{j.source}</td>
                  <td className="px-4 py-2.5">{j.description}</td>
                  <td className="px-4 py-2.5 text-right font-mono">
                    {formatRupiah(j.totalDebit)}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[j.status]}`}
                    >
                      {j.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Link
                      href={`/admin/keuangan/jurnal/${j.id}`}
                      className="font-semibold text-emerald-800 hover:underline"
                    >
                      Detail →
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <CreateManualJournalDialog
        open={openCreate}
        accounts={accounts}
        onClose={() => setOpenCreate(false)}
        onCreated={() => router.refresh()}
      />
    </div>
  );
}

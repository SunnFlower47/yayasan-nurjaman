"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LockOpen } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { DatePicker } from "@/components/shared/DatePicker";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { Select } from "@/components/shared/Select";
import { formatRupiah } from "@/lib/money";
import { createRestrictionReleaseAction } from "../actions/restricted-fund.action";
import type {
  ReleaseReasonValue,
  RestrictedFundItem,
  RestrictionReleaseItem,
} from "../types";

export function RestrictedFundReleaseForm({
  funds,
  onFeedback,
  onCreated,
}: {
  funds: RestrictedFundItem[];
  onFeedback: (msg: { ok: boolean; text: string }) => void;
  onCreated: () => void;
}) {
  const [relFundId, setRelFundId] = useState(funds[0]?.id ?? "");
  const [relDate, setRelDate] = useState("2026-01-20");
  const [relAmount, setRelAmount] = useState("");
  const [relReason, setRelReason] = useState<ReleaseReasonValue>("PURPOSE_MET");
  const [busy, setBusy] = useState(false);

  async function handleRelease(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createRestrictionReleaseAction({
      restrictedFundId: relFundId,
      releaseDate: relDate,
      amount: relAmount || "0",
      reason: relReason,
      notes: null,
    });
    setBusy(false);
    onFeedback({
      ok: res.success,
      text: res.success
        ? `Pelepasan pembatasan dicatat (${res.data?.journalEntryNo ?? ""}).`
        : (res.error ?? "Gagal mencatat pelepasan pembatasan."),
    });
    if (res.success) {
      setRelAmount("");
      onCreated();
    }
  }

  return (
    <form
      onSubmit={handleRelease}
      className="grid grid-cols-1 items-end gap-4 rounded-lg border border-border bg-card p-5 sm:grid-cols-6"
    >
      <div className="sm:col-span-6">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          <LockOpen className="h-4 w-4 text-primary" aria-hidden="true" />
          Catat Pelepasan Pembatasan Dana
        </h3>
      </div>
      <div className="sm:col-span-2">
        <Select
          label="Pilih Dana Terikat"
          value={relFundId}
          onValueChange={setRelFundId}
          options={funds.map((f) => ({ value: f.id, label: `${f.code} — ${f.name}` }))}
        />
      </div>
      <DatePicker
        label="Tanggal Pelepasan"
        value={relDate}
        onChange={setRelDate}
        required
      />
      <MoneyInput
        label="Nominal (Rp)"
        value={relAmount}
        onChange={setRelAmount}
        required
      />
      <Select
        label="Alasan Pembebasan"
        value={relReason}
        onValueChange={(v) => setRelReason(v as ReleaseReasonValue)}
        options={[
          { value: "PURPOSE_MET", label: "Tujuan Terpenuhi" },
          { value: "TIME_EXPIRED", label: "Batas Waktu Berakhir" },
          { value: "OTHER", label: "Lainnya" },
        ]}
      />
      <div className="flex justify-end">
        <Button type="submit" isLoading={busy}>
          Lepaskan Dana
        </Button>
      </div>
    </form>
  );
}

export function RestrictionReleasesTable({
  releases,
}: {
  releases: RestrictionReleaseItem[];
}) {
  if (releases.length === 0) return null;
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="w-full text-left text-xs">
        <thead className="bg-muted/60 border-b border-border text-muted-foreground">
          <tr>
            <th className="px-4 py-2">Tanggal</th>
            <th className="px-4 py-2">Dana</th>
            <th className="px-4 py-2">Alasan</th>
            <th className="px-4 py-2 text-right">Nominal</th>
            <th className="px-4 py-2">Jurnal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {releases.map((r) => (
            <tr key={r.id}>
              <td className="px-4 py-2 font-mono">{r.releaseDate}</td>
              <td className="px-4 py-2">
                {r.fundCode} — {r.fundName}
              </td>
              <td className="px-4 py-2">{r.reason}</td>
              <td className="px-4 py-2 text-right font-mono font-semibold tabular-nums">
                {formatRupiah(r.amount)}
              </td>
              <td className="px-4 py-2">
                <Link
                  href={`/admin/keuangan/jurnal/${r.journalEntryId}`}
                  className="font-mono font-semibold text-primary hover:underline"
                >
                  {r.journalEntryNo ?? r.journalEntryId}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

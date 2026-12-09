"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LockOpen } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { MoneyInput } from "@/components/shared/MoneyInput";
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
  const [relNotes, setRelNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleRelease(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createRestrictionReleaseAction({
      restrictedFundId: relFundId,
      releaseDate: relDate,
      amount: relAmount || "0",
      reason: relReason,
      notes: relNotes || null,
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
      setRelNotes("");
      onCreated();
    }
  }

  return (
    <form
      onSubmit={handleRelease}
      className="grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-6"
    >
      <div className="sm:col-span-6">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-stone-900">
          <LockOpen className="h-4 w-4 text-emerald-700" /> Catat Pelepasan Pembatasan
          Dana
        </h3>
      </div>
      <label className="text-xs font-medium text-stone-700 sm:col-span-2">
        Pilih Dana Terikat
        <select
          required
          value={relFundId}
          onChange={(e) => setRelFundId(e.target.value)}
          className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
        >
          {funds.map((f) => (
            <option key={f.id} value={f.id}>
              {f.code} — {f.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs font-medium text-stone-700">
        Tanggal Pelepasan
        <input
          type="date"
          required
          value={relDate}
          onChange={(e) => setRelDate(e.target.value)}
          className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
        />
      </label>
      <div>
        <MoneyInput
          label="Nominal (Rp)"
          value={relAmount}
          onChange={setRelAmount}
          required
        />
      </div>
      <label className="text-xs font-medium text-stone-700">
        Alasan Pembebasan
        <select
          value={relReason}
          onChange={(e) => setRelReason(e.target.value as ReleaseReasonValue)}
          className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
        >
          <option value="PURPOSE_MET">Tujuan Terpenuhi</option>
          <option value="TIME_EXPIRED">Batas Waktu Berakhir</option>
          <option value="OTHER">Lainnya</option>
        </select>
      </label>
      <div className="flex items-end justify-end">
        <Button type="submit" disabled={busy}>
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
    <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
          <tr>
            <th className="px-4 py-2">Tanggal</th>
            <th className="px-4 py-2">Dana</th>
            <th className="px-4 py-2">Alasan</th>
            <th className="px-4 py-2 text-right">Nominal</th>
            <th className="px-4 py-2">Jurnal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {releases.map((r) => (
            <tr key={r.id}>
              <td className="px-4 py-2 font-mono">{r.releaseDate}</td>
              <td className="px-4 py-2">
                {r.fundCode} — {r.fundName}
              </td>
              <td className="px-4 py-2">{r.reason}</td>
              <td className="px-4 py-2 text-right font-mono font-semibold">
                {formatRupiah(r.amount)}
              </td>
              <td className="px-4 py-2">
                <Link
                  href={`/admin/keuangan/jurnal/${r.journalEntryId}`}
                  className="font-mono font-semibold text-emerald-700 hover:underline"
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

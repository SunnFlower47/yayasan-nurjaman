"use client";

import React, { useState } from "react";
import { Gift } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { createInKindDonationAction } from "../actions/in-kind.action";
import type { ChartOfAccountItem, NetAssetClassValue, PartyItem } from "../types";

function optStr(v: string): string | null {
  return v.trim() || null;
}

function buildInKindMsg(ok: boolean, isRec: boolean, jeNo?: string | null, err?: string) {
  if (!ok) return { ok: false, text: err ?? "Gagal mencatat donasi non-kas." };
  return {
    ok: true,
    text: isRec
      ? `Donasi non-kas diakui (${jeNo ?? ""}).`
      : "Donasi non-kas dicatat di CaLK (tanpa jurnal).",
  };
}

export function InKindForm({
  accounts,
  parties,
  onFeedback,
  onCreated,
}: {
  accounts: ChartOfAccountItem[];
  parties: PartyItem[];
  onFeedback: (msg: { ok: boolean; text: string }) => void;
  onCreated: () => void;
}) {
  const [donationDate, setDonationDate] = useState("2026-01-22");
  const [donorPartyId, setDonorPartyId] = useState("");
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("paket");
  const [estimatedValue, setEstimatedValue] = useState("");
  const [valuationBasis, setValuationBasis] = useState("Harga pasar lokal");
  const [netAssetClass, setNetAssetClass] =
    useState<NetAssetClassValue>("WITHOUT_RESTRICTION");
  const [isRecognized, setIsRecognized] = useState(true);
  const [assetAccountId, setAssetAccountId] = useState(
    accounts.find((a) => a.code === "1-1400")?.id ?? ""
  );
  const [revenueAccountId, setRevenueAccountId] = useState(
    accounts.find((a) => a.code === "4-1300")?.id ?? ""
  );
  const [busy, setBusy] = useState(false);

  const assetAccs = accounts.filter((a) => a.isPostable && a.type === "ASSET");
  const revAccs = accounts.filter((a) => a.isPostable && a.type === "REVENUE");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createInKindDonationAction({
      donationDate,
      donorPartyId: optStr(donorPartyId),
      description,
      quantity: optStr(quantity),
      unit: optStr(unit),
      estimatedValue: estimatedValue || "0",
      valuationBasis: optStr(valuationBasis),
      netAssetClass,
      isRecognized,
      assetAccountId: isRecognized ? assetAccountId : null,
      revenueAccountId: isRecognized ? revenueAccountId : null,
    });
    setBusy(false);
    onFeedback(
      buildInKindMsg(res.success, isRecognized, res.data?.journalEntryNo, res.error)
    );
    if (res.success) {
      setDescription("");
      setEstimatedValue("");
      setQuantity("");
      onCreated();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-6"
    >
      <label className="text-xs font-medium text-stone-700">
        Tanggal
        <input
          type="date"
          required
          value={donationDate}
          onChange={(e) => setDonationDate(e.target.value)}
          className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
        />
      </label>
      <label className="text-xs font-medium text-stone-700 sm:col-span-2">
        Deskripsi Barang / Jasa
        <input
          required
          minLength={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Misal: 40 paket sembako santunan"
          className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
        />
      </label>
      <div>
        <MoneyInput
          label="Nilai Wajar (Rp)"
          value={estimatedValue}
          onChange={setEstimatedValue}
          required
        />
      </div>
      <label className="text-xs font-medium text-stone-700">
        Kuantitas & Satuan
        <div className="mt-1 flex gap-1">
          <input
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="40"
            className="w-16 rounded border border-stone-300 px-2 py-1.5 text-sm"
          />
          <input
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="paket"
            className="w-full rounded border border-stone-300 px-2 py-1.5 text-sm"
          />
        </div>
      </label>
      <label className="text-xs font-medium text-stone-700">
        Donatur
        <select
          value={donorPartyId}
          onChange={(e) => setDonorPartyId(e.target.value)}
          className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
        >
          <option value="">-- Anonim / Umum --</option>
          {parties
            .filter((p) => p.isDonor)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
      </label>
      <label className="text-xs font-medium text-stone-700 sm:col-span-2">
        Dasar Penilaian Wajar
        <input
          value={valuationBasis}
          onChange={(e) => setValuationBasis(e.target.value)}
          className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
        />
      </label>
      <label className="text-xs font-medium text-stone-700">
        Klasifikasi Aset Neto
        <select
          value={netAssetClass}
          onChange={(e) => setNetAssetClass(e.target.value as NetAssetClassValue)}
          className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
        >
          <option value="WITHOUT_RESTRICTION">Tanpa Pembatasan</option>
          <option value="WITH_RESTRICTION">Dengan Pembatasan</option>
        </select>
      </label>
      <div className="flex items-center sm:col-span-3">
        <label className="flex items-center gap-2 text-xs font-medium text-stone-800">
          <input
            type="checkbox"
            checked={isRecognized}
            onChange={(e) => setIsRecognized(e.target.checked)}
          />
          Diakui di Neraca &amp; Buku Besar (bila nonaktif hanya dicatat di CaLK)
        </label>
      </div>
      {isRecognized && (
        <>
          <label className="text-xs font-medium text-stone-700 sm:col-span-3">
            Akun Aset / Persediaan (Debit)
            <select
              required
              value={assetAccountId}
              onChange={(e) => setAssetAccountId(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            >
              {assetAccs.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} — {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-stone-700 sm:col-span-2">
            Akun Pendapatan Non-Kas (Kredit)
            <select
              required
              value={revenueAccountId}
              onChange={(e) => setRevenueAccountId(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            >
              {revAccs.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} — {a.name}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <div className="flex items-end justify-end sm:col-span-6">
        <Button type="submit" disabled={busy}>
          <Gift className="mr-1.5 h-4 w-4" /> Catat Donasi Non-Kas
        </Button>
      </div>
    </form>
  );
}

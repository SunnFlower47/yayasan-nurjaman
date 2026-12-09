"use client";

import React, { useState } from "react";
import { Gift } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Checkbox } from "@/components/shared/Checkbox";
import { DatePicker } from "@/components/shared/DatePicker";
import { Input } from "@/components/shared/Input";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { Select } from "@/components/shared/Select";
import { createInKindDonationAction } from "../actions/in-kind.action";
import type { ChartOfAccountItem, NetAssetClassValue, PartyItem } from "../types";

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
      donorPartyId: donorPartyId.trim() || null,
      description,
      quantity: quantity.trim() || null,
      unit: unit.trim() || null,
      estimatedValue: estimatedValue || "0",
      valuationBasis: valuationBasis.trim() || null,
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
      className="grid grid-cols-1 items-end gap-4 rounded-lg border border-border bg-card p-5 sm:grid-cols-6"
    >
      <DatePicker
        label="Tanggal"
        value={donationDate}
        onChange={setDonationDate}
        required
      />
      <div className="sm:col-span-2">
        <Input
          label="Deskripsi Barang / Jasa"
          required
          minLength={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Misal: 40 paket sembako santunan"
        />
      </div>
      <MoneyInput
        label="Nilai Wajar (Rp)"
        value={estimatedValue}
        onChange={setEstimatedValue}
        required
      />
      <div className="grid grid-cols-2 gap-2">
        <Input
          label="Jumlah"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="40"
        />
        <Input
          label="Satuan"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          placeholder="paket"
        />
      </div>
      <Select
        label="Donatur"
        value={donorPartyId}
        onValueChange={setDonorPartyId}
        options={[
          { value: "", label: "-- Anonim / Umum --" },
          ...parties
            .filter((p) => p.isDonor)
            .map((p) => ({ value: p.id, label: p.name })),
        ]}
      />
      <div className="sm:col-span-2">
        <Input
          label="Dasar Penilaian Wajar"
          value={valuationBasis}
          onChange={(e) => setValuationBasis(e.target.value)}
        />
      </div>
      <Select
        label="Klasifikasi Aset Neto"
        value={netAssetClass}
        onValueChange={(v) => setNetAssetClass(v as NetAssetClassValue)}
        options={[
          { value: "WITHOUT_RESTRICTION", label: "Tanpa Pembatasan" },
          { value: "WITH_RESTRICTION", label: "Dengan Pembatasan" },
        ]}
      />
      <div className="flex items-center sm:col-span-3">
        <Checkbox
          checked={isRecognized}
          onCheckedChange={setIsRecognized}
          label="Diakui di Neraca & Buku Besar (bila nonaktif hanya dicatat di CaLK)"
        />
      </div>
      {isRecognized && (
        <>
          <div className="sm:col-span-3">
            <Select
              label="Akun Aset / Persediaan (Debit)"
              value={assetAccountId}
              onValueChange={setAssetAccountId}
              options={assetAccs.map((a) => ({
                value: a.id,
                label: `${a.code} — ${a.name}`,
              }))}
            />
          </div>
          <div className="sm:col-span-2">
            <Select
              label="Akun Pendapatan Non-Kas (Kredit)"
              value={revenueAccountId}
              onValueChange={setRevenueAccountId}
              options={revAccs.map((a) => ({
                value: a.id,
                label: `${a.code} — ${a.name}`,
              }))}
            />
          </div>
        </>
      )}
      <div className="flex justify-end sm:col-span-6">
        <Button type="submit" isLoading={busy}>
          <Gift className="h-4 w-4" aria-hidden="true" />
          Catat Donasi Non-Kas
        </Button>
      </div>
    </form>
  );
}

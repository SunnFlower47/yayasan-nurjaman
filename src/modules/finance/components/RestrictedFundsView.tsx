"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { formatRupiah } from "@/lib/money";
import { upsertRestrictedFundAction } from "../actions/restricted-fund.action";
import {
  RestrictedFundReleaseForm,
  RestrictionReleasesTable,
} from "./RestrictedFundReleaseForm";
import type {
  PartyItem,
  RestrictedFundItem,
  RestrictionReleaseItem,
  RestrictionTypeValue,
} from "../types";

export function RestrictedFundsView({
  funds,
  releases,
  parties,
  canManageFunds,
  canReleaseFunds,
}: {
  funds: RestrictedFundItem[];
  releases: RestrictionReleaseItem[];
  parties: PartyItem[];
  canManageFunds: boolean;
  canReleaseFunds: boolean;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [donorPartyId, setDonorPartyId] = useState("");
  const [restrictionType, setRestrictionType] = useState<RestrictionTypeValue>("PURPOSE");
  const [targetAmount, setTargetAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleAddFund(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await upsertRestrictedFundAction({
      code: code.toUpperCase(),
      name,
      purpose,
      donorPartyId: donorPartyId || null,
      restrictionType,
      targetAmount: targetAmount || null,
      status: "ACTIVE",
    });
    setBusy(false);
    setMsg({
      ok: res.success,
      text: res.success
        ? "Dana terikat berhasil dibuat."
        : (res.error ?? "Gagal menyimpan dana terikat."),
    });
    if (res.success) {
      setCode("");
      setName("");
      setPurpose("");
      setTargetAmount("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dana Terikat & Pelepasan Pembatasan (ISAK 35)"
        description="Saldo dana dihitung dinamis dari agregasi baris jurnal. Aturan reklasifikasi 5-9100 -> 4-2100 berlabel PERLU VERIFIKASI AKUNTAN."
      />
      <Alert variant="warning" title="PERLU VERIFIKASI AKUNTAN">
        Definisi sisa saldo bersih dana terikat (penerimaan dikurangi pelepasan vs
        pengeluaran langsung pada dana terikat) ditampilkan transparan sesuai jurnal untuk
        ditelaah akuntan yayasan.
      </Alert>
      {msg && <Alert variant={msg.ok ? "success" : "danger"}>{msg.text}</Alert>}

      {canManageFunds && (
        <form
          onSubmit={handleAddFund}
          className="grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-6"
        >
          <label className="text-xs font-medium text-stone-700">
            Kode Dana
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="DANA-ASRAMA-01"
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm uppercase"
            />
          </label>
          <label className="text-xs font-medium text-stone-700 sm:col-span-2">
            Nama Dana Terikat
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dana Pembangunan Asrama"
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            />
          </label>
          <label className="text-xs font-medium text-stone-700">
            Jenis Pembatasan
            <select
              value={restrictionType}
              onChange={(e) => setRestrictionType(e.target.value as RestrictionTypeValue)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            >
              <option value="PURPOSE">Tujuan Khusus</option>
              <option value="TIME">Batas Waktu</option>
              <option value="PURPOSE_AND_TIME">Tujuan & Waktu</option>
            </select>
          </label>
          <label className="text-xs font-medium text-stone-700">
            Donatur (Opsional)
            <select
              value={donorPartyId}
              onChange={(e) => setDonorPartyId(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            >
              <option value="">-- Umum / Multi-Donatur --</option>
              {parties
                .filter((p) => p.isDonor)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </label>
          <div>
            <MoneyInput
              label="Target (Opsional)"
              value={targetAmount}
              onChange={setTargetAmount}
            />
          </div>
          <label className="text-xs font-medium text-stone-700 sm:col-span-5">
            Akad / Tujuan Pembatasan
            <input
              required
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            />
          </label>
          <div className="flex items-end justify-end">
            <Button type="submit" disabled={busy}>
              Simpan Dana
            </Button>
          </div>
        </form>
      )}

      {funds.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
          <ShieldAlert className="mx-auto mb-2 h-6 w-6 text-stone-400" />
          Belum ada dana terikat terdaftar.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs text-stone-600">
              <tr>
                <th className="px-4 py-3">Kode & Nama Dana</th>
                <th className="px-4 py-3 text-right">Penerimaan</th>
                <th className="px-4 py-3 text-right">Realisasi Beban</th>
                <th className="px-4 py-3 text-right">Dilepas (Release)</th>
                <th className="px-4 py-3 text-right">Belum Dilepas</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {funds.map((f) => (
                <tr key={f.id}>
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs font-bold text-stone-900">
                      {f.code}
                    </div>
                    <div className="font-medium text-stone-800">{f.name}</div>
                    <div className="text-xs text-stone-500">{f.purpose}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs">
                    {formatRupiah(f.totalRevenue)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs">
                    {formatRupiah(f.totalExpense)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs">
                    {formatRupiah(f.totalReleased)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-bold text-emerald-800">
                    {formatRupiah(f.unreleasedBalance)}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">{f.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canReleaseFunds && funds.length > 0 && (
        <RestrictedFundReleaseForm
          funds={funds}
          onFeedback={setMsg}
          onCreated={() => router.refresh()}
        />
      )}

      <RestrictionReleasesTable releases={releases} />
    </div>
  );
}

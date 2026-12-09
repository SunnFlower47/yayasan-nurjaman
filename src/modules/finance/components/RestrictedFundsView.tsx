"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { Input } from "@/components/shared/Input";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { Select } from "@/components/shared/Select";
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
        breadcrumb={[
          { label: "Ringkasan", href: "/admin" },
          { label: "Keuangan", href: "/admin/keuangan/transaksi" },
          { label: "Dana Terikat" },
        ]}
        title="Dana Terikat & Pelepasan Pembatasan (ISAK 35)"
        description="Saldo dana dihitung dinamis dari agregasi baris jurnal. Aturan reklasifikasi 5-9100 -> 4-2100 berlabel PERLU VERIFIKASI AKUNTAN."
        icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />}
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
          className="grid grid-cols-1 items-end gap-4 rounded-lg border border-border bg-card p-5 sm:grid-cols-6"
        >
          <Input
            label="Kode Dana"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="DANA-ASRAMA-01"
            className="uppercase"
          />
          <div className="sm:col-span-2">
            <Input
              label="Nama Dana Terikat"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dana Pembangunan Asrama"
            />
          </div>
          <Select
            label="Jenis Pembatasan"
            value={restrictionType}
            onValueChange={(v) => setRestrictionType(v as RestrictionTypeValue)}
            options={[
              { value: "PURPOSE", label: "Tujuan Khusus" },
              { value: "TIME", label: "Batas Waktu" },
              { value: "PURPOSE_AND_TIME", label: "Tujuan & Waktu" },
            ]}
          />
          <Select
            label="Donatur (Opsional)"
            value={donorPartyId}
            onValueChange={setDonorPartyId}
            options={[
              { value: "", label: "-- Umum / Multi-Donatur --" },
              ...parties
                .filter((p) => p.isDonor)
                .map((p) => ({ value: p.id, label: p.name })),
            ]}
          />
          <MoneyInput
            label="Target (Opsional)"
            value={targetAmount}
            onChange={setTargetAmount}
          />
          <div className="sm:col-span-5">
            <Input
              label="Akad / Tujuan Pembatasan"
              required
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" isLoading={busy}>
              Simpan Dana
            </Button>
          </div>
        </form>
      )}

      {funds.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          <ShieldAlert
            className="mx-auto mb-2 h-6 w-6 text-muted-foreground"
            aria-hidden="true"
          />
          Belum ada dana terikat terdaftar.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/60 border-b border-border text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Kode &amp; Nama Dana</th>
                <th className="px-4 py-3 text-right">Penerimaan</th>
                <th className="px-4 py-3 text-right">Realisasi Beban</th>
                <th className="px-4 py-3 text-right">Dilepas (Release)</th>
                <th className="px-4 py-3 text-right">Belum Dilepas</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {funds.map((f) => (
                <tr key={f.id}>
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs font-bold text-foreground">
                      {f.code}
                    </div>
                    <div className="font-medium text-foreground">{f.name}</div>
                    <div className="text-xs text-muted-foreground">{f.purpose}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                    {formatRupiah(f.totalRevenue)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                    {formatRupiah(f.totalExpense)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                    {formatRupiah(f.totalReleased)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-bold tabular-nums text-primary">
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

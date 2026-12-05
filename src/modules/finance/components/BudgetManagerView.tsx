"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { createBudgetVersionAction } from "../actions/budget.action";
import { BudgetVersionCard } from "./BudgetVersionCard";
import type { BudgetVersionItem, ChartOfAccountItem, FiscalYearItem } from "../types";

export function BudgetManagerView({
  versions,
  fiscalYears,
  accounts,
  canManage,
}: {
  versions: BudgetVersionItem[];
  fiscalYears: FiscalYearItem[];
  accounts: ChartOfAccountItem[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [fiscalYearId, setFiscalYearId] = useState(fiscalYears[0]?.id ?? "");
  const [name, setName] = useState("");
  const [copyFromVersionId, setCopyFromVersionId] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleCreateVersion(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await createBudgetVersionAction({
      fiscalYearId,
      name,
      copyFromVersionId: copyFromVersionId || null,
    });
    setBusy(false);
    setMsg({
      ok: res.success,
      text: res.success
        ? `Versi anggaran v${res.data?.versionNo ?? ""} dibuat.`
        : (res.error ?? "Gagal membuat versi anggaran."),
    });
    if (res.success) {
      setName("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pagu Anggaran & Perbandingan Realisasi"
        description="Pagu berstatus APPROVED terkunci permanen. Revisi wajib dibuat dalam versi baru yang meng-supersede versi sebelumnya."
      />
      {msg && <Alert variant={msg.ok ? "success" : "danger"}>{msg.text}</Alert>}

      {canManage && (
        <form
          onSubmit={handleCreateVersion}
          className="grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-5"
        >
          <label className="text-xs font-medium text-stone-700">
            Tahun Buku
            <select
              required
              value={fiscalYearId}
              onChange={(e) => setFiscalYearId(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            >
              {fiscalYears.map((fy) => (
                <option key={fy.id} value={fy.id}>
                  {fy.code}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-stone-700 sm:col-span-2">
            Nama Versi Pagu Anggaran
            <input
              required
              minLength={3}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Misal: APB Yayasan 2026 Awal"
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            />
          </label>
          <label className="text-xs font-medium text-stone-700">
            Salin dari Versi (Opsional)
            <select
              value={copyFromVersionId}
              onChange={(e) => setCopyFromVersionId(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            >
              <option value="">-- Mulai Kosong --</option>
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.versionNo} — {v.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end justify-end">
            <Button type="submit" disabled={busy}>
              <Calculator className="mr-1.5 h-4 w-4" /> Buat Versi Baru
            </Button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {versions.map((v) => (
          <BudgetVersionCard
            key={v.id}
            version={v}
            accounts={accounts}
            canManage={canManage}
            onFeedback={setMsg}
            onChanged={() => router.refresh()}
          />
        ))}
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { Input } from "@/components/shared/Input";
import { Select } from "@/components/shared/Select";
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
        breadcrumb={[
          { label: "Ringkasan", href: "/admin" },
          { label: "Keuangan", href: "/admin/keuangan/transaksi" },
          { label: "Anggaran" },
        ]}
        title="Pagu Anggaran & Perbandingan Realisasi"
        description="Pagu berstatus APPROVED terkunci permanen. Revisi wajib dibuat dalam versi baru yang meng-supersede versi sebelumnya."
        icon={<Calculator className="h-5 w-5" aria-hidden="true" />}
      />
      {msg && <Alert variant={msg.ok ? "success" : "danger"}>{msg.text}</Alert>}

      {canManage && (
        <form
          onSubmit={handleCreateVersion}
          className="grid grid-cols-1 items-end gap-4 rounded-lg border border-border bg-card p-5 sm:grid-cols-5"
        >
          <Select
            label="Tahun Buku"
            value={fiscalYearId}
            onValueChange={setFiscalYearId}
            options={fiscalYears.map((fy) => ({ value: fy.id, label: fy.code }))}
          />
          <div className="sm:col-span-2">
            <Input
              label="Nama Versi Pagu Anggaran"
              required
              minLength={3}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Misal: APB Yayasan 2026 Awal"
            />
          </div>
          <Select
            label="Salin dari Versi (Opsional)"
            value={copyFromVersionId}
            onValueChange={setCopyFromVersionId}
            options={[
              { value: "", label: "-- Mulai Kosong --" },
              ...versions.map((v) => ({
                value: v.id,
                label: `v${v.versionNo} — ${v.name}`,
              })),
            ]}
          />
          <div className="flex justify-end">
            <Button type="submit" isLoading={busy}>
              <Calculator className="h-4 w-4" aria-hidden="true" />
              Buat Versi Baru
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

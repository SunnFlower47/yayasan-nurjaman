"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Landmark, Plus } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { Input } from "@/components/shared/Input";
import { Select } from "@/components/shared/Select";
import { upsertCashBankAccountAction } from "../actions/coa.action";
import type { CashBankAccountItem, ChartOfAccountItem } from "../types";

export function CashBankSection({
  cashBanks,
  accounts,
  canManage,
}: {
  cashBanks: CashBankAccountItem[];
  accounts: ChartOfAccountItem[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [accountId, setAccountId] = useState(
    accounts.find((a) => a.isCashBank && a.isPostable)?.id ?? ""
  );
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"CASH" | "BANK">("BANK");
  const [accountNumber, setAccountNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const eligibleAccounts = accounts.filter((a) => a.isCashBank && a.isPostable);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await upsertCashBankAccountAction({
      accountId,
      name,
      kind,
      bankName: null,
      accountNumber: accountNumber || null,
      holderName: null,
      isActive: true,
    });
    setBusy(false);
    setFeedback({
      ok: res.success,
      msg: res.success
        ? "Rekening kas/bank berhasil ditambahkan."
        : (res.error ?? "Gagal menambah rekening kas/bank."),
    });
    if (res.success) {
      setName("");
      setAccountNumber("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <Landmark className="h-5 w-5 text-primary" aria-hidden="true" />
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Akun Kas &amp; Rekening Bank Yayasan
          </h2>
          <p className="text-xs text-muted-foreground">
            Nomor rekening terenkripsi AES-256-GCM dan ditampilkan tersamar.
          </p>
        </div>
      </div>

      {feedback && (
        <Alert variant={feedback.ok ? "success" : "danger"}>{feedback.msg}</Alert>
      )}

      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/60 text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Akun COA</th>
              <th className="px-3 py-2">Nama Kas / Rekening</th>
              <th className="px-3 py-2">Jenis</th>
              <th className="px-3 py-2">Bank &amp; No. Rekening</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {cashBanks.map((cb) => (
              <tr key={cb.id}>
                <td className="px-3 py-2 font-mono">{cb.accountCode}</td>
                <td className="px-3 py-2 font-medium">{cb.name}</td>
                <td className="px-3 py-2">{cb.kind}</td>
                <td className="px-3 py-2">
                  {cb.bankName ? `${cb.bankName} ` : ""}
                  <span className="font-mono">{cb.accountNumberMask ?? "-"}</span>
                </td>
                <td className="px-3 py-2">{cb.isActive ? "Aktif" : "Nonaktif"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canManage && eligibleAccounts.length > 0 && (
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="bg-muted/40 grid grid-cols-1 items-end gap-3 rounded-md border border-border p-4 sm:grid-cols-6"
        >
          <div className="sm:col-span-2">
            <Select
              label="Akun COA Kas/Bank"
              ariaLabel="Akun COA Kas/Bank"
              value={accountId}
              onValueChange={setAccountId}
              options={eligibleAccounts.map((a) => ({
                value: a.id,
                label: `${a.code} — ${a.name}`,
              }))}
            />
          </div>
          <Input
            label="Nama Kas / Rekening"
            required
            placeholder="Nama kas/rekening..."
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Select
            label="Jenis Kas/Bank"
            ariaLabel="Jenis Kas/Bank"
            value={kind}
            onValueChange={(v) => setKind(v as "CASH" | "BANK")}
            options={[
              { value: "CASH", label: "CASH" },
              { value: "BANK", label: "BANK" },
            ]}
          />
          <Input
            label="No. Rekening (Terenkripsi)"
            placeholder="Opsional"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm" isLoading={busy}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tambah Rekening
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

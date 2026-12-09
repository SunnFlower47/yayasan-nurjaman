"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Landmark, Plus } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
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
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [holderName, setHolderName] = useState("");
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
      bankName: bankName || null,
      accountNumber: accountNumber || null,
      holderName: holderName || null,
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
      setBankName("");
      setAccountNumber("");
      setHolderName("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
      <div className="flex items-center gap-2">
        <Landmark className="h-5 w-5 text-emerald-800" />
        <div>
          <h2 className="text-base font-semibold text-stone-900">
            Akun Kas &amp; Rekening Bank Yayasan
          </h2>
          <p className="text-xs text-stone-500">
            Nomor rekening terenkripsi AES-256-GCM dan ditampilkan tersamar.
          </p>
        </div>
      </div>

      {feedback && (
        <Alert variant={feedback.ok ? "success" : "danger"}>{feedback.msg}</Alert>
      )}

      <div className="overflow-x-auto rounded-lg border border-stone-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-stone-50 text-stone-600">
            <tr>
              <th className="px-3 py-2">Akun COA</th>
              <th className="px-3 py-2">Nama Kas / Rekening</th>
              <th className="px-3 py-2">Jenis</th>
              <th className="px-3 py-2">Bank &amp; No. Rekening</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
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
          className="grid grid-cols-1 gap-3 rounded-lg border border-stone-200 bg-stone-50 p-4 sm:grid-cols-6"
        >
          <select
            aria-label="Akun COA Kas/Bank"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className="rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
          >
            {eligibleAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code} — {a.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Nama kas/rekening..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          />
          <select
            aria-label="Jenis Kas/Bank"
            value={kind}
            onChange={(e) => setKind(e.target.value as "CASH" | "BANK")}
            className="rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="CASH">CASH</option>
            <option value="BANK">BANK</option>
          </select>
          <input
            placeholder="No. Rekening (terenkripsi)"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            className="rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          />
          <Button type="submit" size="sm" isLoading={busy}>
            <Plus className="h-3.5 w-3.5" /> Tambah Rekening
          </Button>
        </form>
      )}
    </div>
  );
}

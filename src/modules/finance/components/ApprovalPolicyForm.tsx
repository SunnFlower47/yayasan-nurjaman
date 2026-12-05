"use client";

import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { upsertApprovalPolicyAction } from "../actions/approval.action";
import type { ApprovalAppliesToValue } from "../types";

export function ApprovalPolicyForm({
  roles,
  onFeedback,
  onCreated,
  onRequireReauth,
}: {
  roles: { id: string; code: string; name: string }[];
  onFeedback: (res: { ok: boolean; text: string }) => void;
  onCreated: () => void;
  onRequireReauth: (retry: () => Promise<void>) => void;
}) {
  const [name, setName] = useState("");
  const [appliesTo, setAppliesTo] = useState<ApprovalAppliesToValue>("EXPENSE");
  const [minAmount, setMinAmount] = useState("1000000");
  const [maxAmount, setMaxAmount] = useState("");
  const [requiredRoleId, setRequiredRoleId] = useState(
    roles.find((r) => r.code === "KETUA")?.id ?? roles[0]?.id ?? ""
  );
  const [forbidSelfApproval, setForbidSelfApproval] = useState(true);
  const [busy, setBusy] = useState(false);

  async function savePolicy() {
    setBusy(true);
    const res = await upsertApprovalPolicyAction({
      name,
      appliesTo,
      minAmount: minAmount || "0",
      maxAmount: maxAmount || null,
      requiredRoleId,
      stepsRequired: 1,
      forbidSelfApproval,
      priority: 10,
      isActive: true,
    });
    setBusy(false);
    if (res.requiresReauth) {
      onRequireReauth(savePolicy);
      return;
    }
    onFeedback({
      ok: res.success,
      text: res.success
        ? "Kebijakan approval berhasil disimpan."
        : (res.error ?? "Gagal menyimpan kebijakan."),
    });
    if (res.success) {
      setName("");
      onCreated();
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void savePolicy();
      }}
      className="grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-6"
    >
      <label className="text-xs font-medium text-stone-700 sm:col-span-2">
        Nama Kebijakan
        <input
          required
          minLength={3}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Misal: Pengeluaran >= Rp 1 jt wajib Ketua"
          className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
        />
      </label>
      <label className="text-xs font-medium text-stone-700">
        Berlaku Untuk
        <select
          value={appliesTo}
          onChange={(e) => setAppliesTo(e.target.value as ApprovalAppliesToValue)}
          className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
        >
          <option value="EXPENSE">EXPENSE</option>
          <option value="INCOME">INCOME</option>
          <option value="TRANSFER">TRANSFER</option>
        </select>
      </label>
      <div>
        <MoneyInput
          label="Minimal (Rp)"
          value={minAmount}
          onChange={setMinAmount}
          required
        />
      </div>
      <div>
        <MoneyInput
          label="Maksimal (Opsional)"
          value={maxAmount}
          onChange={setMaxAmount}
        />
      </div>
      <label className="text-xs font-medium text-stone-700">
        Peran Penyetuju
        <select
          value={requiredRoleId}
          onChange={(e) => setRequiredRoleId(e.target.value)}
          className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
        >
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center justify-between sm:col-span-6">
        <label className="flex items-center gap-2 text-xs text-stone-700">
          <input
            type="checkbox"
            checked={forbidSelfApproval}
            onChange={(e) => setForbidSelfApproval(e.target.checked)}
          />
          Larang pemohon menyetujui pengajuannya sendiri (forbid_self_approval)
        </label>
        <Button type="submit" disabled={busy}>
          <ShieldCheck className="mr-1.5 h-4 w-4" /> Tambah Kebijakan
        </Button>
      </div>
    </form>
  );
}

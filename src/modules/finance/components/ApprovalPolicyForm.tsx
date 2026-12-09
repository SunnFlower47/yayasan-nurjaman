"use client";

import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Checkbox } from "@/components/shared/Checkbox";
import { Input } from "@/components/shared/Input";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { Select } from "@/components/shared/Select";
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
      className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-card p-5 sm:grid-cols-6"
    >
      <div className="sm:col-span-2">
        <Input
          label="Nama Kebijakan"
          required
          minLength={3}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Misal: Pengeluaran >= Rp 1 jt wajib Ketua"
        />
      </div>
      <Select
        label="Berlaku Untuk"
        value={appliesTo}
        onValueChange={(v) => setAppliesTo(v as ApprovalAppliesToValue)}
        options={[
          { value: "EXPENSE", label: "EXPENSE" },
          { value: "INCOME", label: "INCOME" },
          { value: "TRANSFER", label: "TRANSFER" },
        ]}
      />
      <MoneyInput
        label="Minimal (Rp)"
        value={minAmount}
        onChange={setMinAmount}
        required
      />
      <MoneyInput label="Maksimal (Opsional)" value={maxAmount} onChange={setMaxAmount} />
      <Select
        label="Peran Penyetuju"
        value={requiredRoleId}
        onValueChange={setRequiredRoleId}
        options={roles.map((r) => ({ value: r.id, label: r.name }))}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-6">
        <Checkbox
          checked={forbidSelfApproval}
          onCheckedChange={setForbidSelfApproval}
          label="Larang pemohon menyetujui pengajuannya sendiri (forbid_self_approval)"
        />
        <Button type="submit" isLoading={busy}>
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Tambah Kebijakan
        </Button>
      </div>
    </form>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import {
  ReauthDialog,
  type ReauthenticateHandler,
} from "@/components/shared/ReauthDialog";
import { formatRupiah } from "@/lib/money";
import { decideApprovalAction } from "../actions/approval.action";
import { ApprovalPolicyForm } from "./ApprovalPolicyForm";
import type { ApprovalPolicyItem, ApprovalRequestItem } from "../types";

export function ApprovalPoliciesView({
  policies,
  requests,
  roles,
  canManagePolicies,
  canApprove,
  onReauthenticate,
}: {
  policies: ApprovalPolicyItem[];
  requests: ApprovalRequestItem[];
  roles: { id: string; code: string; name: string }[];
  canManagePolicies: boolean;
  canApprove: boolean;
  onReauthenticate: ReauthenticateHandler;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  async function handleDecide(requestId: string, decision: "APPROVE" | "REJECT") {
    setBusy(true);
    setMsg(null);
    const res = await decideApprovalAction({ requestId, decision });
    setBusy(false);
    setMsg({
      ok: res.success,
      text: res.success
        ? `Keputusan ${decision} dicatat.`
        : (res.error ?? "Gagal memproses persetujuan."),
    });
    if (res.success) router.refresh();
  }

  const pendingReqs = requests.filter((r) => r.status === "PENDING");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kebijakan & Antrean Persetujuan Keuangan"
        description="Jika belum ada kebijakan aktif yang cocok, transaksi dapat langsung diposting tanpa antrean."
      />
      {msg && <Alert variant={msg.ok ? "success" : "danger"}>{msg.text}</Alert>}

      {canManagePolicies && (
        <ApprovalPolicyForm
          roles={roles}
          onFeedback={setMsg}
          onCreated={() => router.refresh()}
          onRequireReauth={(retry) => setPendingRetry(() => retry)}
        />
      )}

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-stone-900">
          Antrean Menunggu Persetujuan ({pendingReqs.length})
        </h3>
        {pendingReqs.length === 0 ? (
          <p className="rounded-lg border border-stone-200 bg-white p-4 text-xs text-stone-500">
            Tidak ada pengajuan transaksi yang menunggu persetujuan saat ini.
          </p>
        ) : (
          <div className="space-y-2">
            {pendingReqs.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4"
              >
                <div>
                  <p className="text-sm font-semibold text-stone-900">
                    {r.transactionSummary?.description ?? r.policyName}
                  </p>
                  <p className="text-xs text-stone-600">
                    Pemohon: {r.requesterName} • Kebijakan: {r.policyName} (Peran:{" "}
                    {r.requiredRoleName})
                    {r.transactionSummary
                      ? ` • ${formatRupiah(r.transactionSummary.amount)}`
                      : ""}
                  </p>
                  {r.transactionId && (
                    <Link
                      href={`/admin/keuangan/transaksi/${r.transactionId}`}
                      className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                      Lihat Detail Transaksi
                    </Link>
                  )}
                </div>
                {canApprove && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => handleDecide(r.id, "APPROVE")}
                    >
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Setujui
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={busy}
                      onClick={() => handleDecide(r.id, "REJECT")}
                    >
                      <XCircle className="mr-1 h-3.5 w-3.5" /> Tolak
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50 text-xs text-stone-600">
            <tr>
              <th className="px-4 py-3">Kebijakan</th>
              <th className="px-4 py-3">Jenis</th>
              <th className="px-4 py-3">Rentang Nominal</th>
              <th className="px-4 py-3">Peran Wajib</th>
              <th className="px-4 py-3">Anti Self-Approve</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {policies.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-medium text-stone-900">{p.name}</td>
                <td className="px-4 py-3 text-xs font-semibold">{p.appliesTo}</td>
                <td className="px-4 py-3 font-mono text-xs">
                  {formatRupiah(p.minAmount)} –{" "}
                  {p.maxAmount ? formatRupiah(p.maxAmount) : "Tak terbatas"}
                </td>
                <td className="px-4 py-3 text-xs">{p.requiredRoleName}</td>
                <td className="px-4 py-3 text-xs">
                  {p.forbidSelfApproval ? "Dilarang" : "Diizinkan"}
                </td>
                <td className="px-4 py-3 text-xs">{p.isActive ? "Aktif" : "Nonaktif"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <ReauthDialog
        open={Boolean(pendingRetry)}
        onClose={() => setPendingRetry(null)}
        onReauthenticate={onReauthenticate}
        onSuccess={async () => {
          const fn = pendingRetry;
          setPendingRetry(null);
          if (fn) await fn();
        }}
      />
    </div>
  );
}

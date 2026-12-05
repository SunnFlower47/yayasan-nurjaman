"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarRange, Lock, LockOpen, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import {
  ReauthDialog,
  type ReauthenticateHandler,
} from "@/components/shared/ReauthDialog";
import {
  closePeriodAction,
  createFiscalYearAction,
  reopenPeriodAction,
} from "../actions/period.action";
import type { FiscalYearItem, PeriodLogItem } from "../types";
import { PeriodLogsTable } from "./PeriodLogsTable";

export function PeriodsManagerView({
  fiscalYears,
  logs,
  canClose,
  canReopen,
  onReauthenticate,
}: {
  fiscalYears: FiscalYearItem[];
  logs: PeriodLogItem[];
  canClose: boolean;
  canReopen: boolean;
  onReauthenticate: ReauthenticateHandler;
}) {
  const router = useRouter();
  const [newYear, setNewYear] = useState("2027");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [reopenTargetId, setReopenTargetId] = useState<string | null>(null);
  const [reopenReason, setReopenReason] = useState("");
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  async function handleCreateYear(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await createFiscalYearAction(Number.parseInt(newYear, 10));
    setBusy(false);
    if (res.requiresReauth) {
      setPendingRetry(() => () => handleCreateYear(e));
      return;
    }
    setFeedback({
      ok: res.success,
      msg: res.success
        ? `Tahun buku ${res.data?.code} & 12 periode otomatis berhasil dibuat.`
        : (res.error ?? "Gagal menambah tahun buku."),
    });
    if (res.success) router.refresh();
  }

  async function handleClose(periodId: string) {
    setBusy(true);
    setFeedback(null);
    const res = await closePeriodAction(periodId);
    setBusy(false);
    if (res.requiresReauth) {
      setPendingRetry(() => () => handleClose(periodId));
      return;
    }
    setFeedback({
      ok: res.success,
      msg: res.success
        ? "Periode berhasil ditutup (CLOSED)."
        : (res.error ?? "Gagal menutup periode."),
    });
    if (res.success) router.refresh();
  }

  async function handleConfirmReopen(e: React.FormEvent) {
    e.preventDefault();
    if (!reopenTargetId) return;
    setBusy(true);
    setFeedback(null);
    const res = await reopenPeriodAction({
      periodId: reopenTargetId,
      reason: reopenReason,
    });
    setBusy(false);
    if (res.requiresReauth) {
      setPendingRetry(() => () => handleConfirmReopen(e));
      return;
    }
    if (!res.success) {
      setFeedback({ ok: false, msg: res.error ?? "Gagal membuka kembali periode." });
      return;
    }
    setReopenTargetId(null);
    setReopenReason("");
    setFeedback({
      ok: true,
      msg: "Periode dibuka kembali (REOPEN) dan tercatat di log.",
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tahun Buku & Periode Akuntansi"
        description="Penutupan dan pembukaan kembali periode wajib re-autentikasi 2FA; jurnal ke periode CLOSED ditolak trigger basis data."
        icon={<CalendarRange className="h-5 w-5" />}
        actions={
          canClose ? (
            <form onSubmit={(e) => void handleCreateYear(e)} className="flex gap-2">
              <input
                type="number"
                min={2020}
                max={2099}
                aria-label="Tahun buku baru"
                value={newYear}
                onChange={(e) => setNewYear(e.target.value)}
                className="w-24 rounded-md border border-stone-300 px-2.5 py-1.5 font-mono text-sm"
              />
              <Button type="submit" size="sm" isLoading={busy}>
                <Plus className="h-4 w-4" /> Buat Tahun Buku
              </Button>
            </form>
          ) : undefined
        }
      />

      {feedback && (
        <Alert variant={feedback.ok ? "success" : "danger"}>{feedback.msg}</Alert>
      )}

      {fiscalYears.map((fy) => (
        <div
          key={fy.id}
          className="space-y-3 rounded-xl border border-stone-200 bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-stone-900">
              Tahun Buku {fy.code} ({fy.startDate} s.d. {fy.endDate})
            </h2>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
              {fy.status}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {fy.periods.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-lg border border-stone-200 p-3 text-xs"
              >
                <div>
                  <div className="flex items-center justify-between font-semibold">
                    <span>Periode {String(p.periodNo).padStart(2, "0")}</span>
                    <span
                      className={
                        p.status === "OPEN" ? "text-emerald-700" : "text-red-700"
                      }
                    >
                      {p.status}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-stone-500">
                    {p.startDate} .. {p.endDate}
                  </p>
                </div>

                <div className="mt-2.5 flex gap-2">
                  {p.status === "OPEN" && canClose && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void handleClose(p.id)}
                    >
                      <Lock className="h-3 w-3" /> Tutup
                    </Button>
                  )}
                  {p.status === "CLOSED" && canReopen && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        setReopenTargetId(p.id);
                        setReopenReason("");
                      }}
                    >
                      <LockOpen className="h-3 w-3" /> Buka Kembali
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <PeriodLogsTable logs={logs} />

      {reopenTargetId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4"
        >
          <form
            onSubmit={(e) => void handleConfirmReopen(e)}
            className="w-full max-w-md space-y-4 rounded-xl border border-stone-200 bg-white p-6 shadow-xl"
          >
            <h2 className="text-base font-semibold text-stone-900">
              Buka Kembali Periode Akuntansi
            </h2>
            <p className="text-xs text-stone-600">
              Alasan wajib diisi (minimal 10 karakter) dan tercatat permanen di{" "}
              <code>period_status_log</code>.
            </p>
            <textarea
              required
              minLength={10}
              rows={3}
              aria-label="Alasan pembukaan kembali periode"
              placeholder="Contoh: Koreksi pencatatan kuitansi termin yang terlambat..."
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              className="w-full rounded-md border border-stone-300 p-2.5 text-sm"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setReopenTargetId(null)}
              >
                Batal
              </Button>
              <Button type="submit" isLoading={busy}>
                Konfirmasi Buka Periode
              </Button>
            </div>
          </form>
        </div>
      )}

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

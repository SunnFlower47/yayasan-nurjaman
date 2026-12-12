"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarRange, Lock, LockOpen, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { Dialog } from "@/components/shared/Dialog";
import { Input } from "@/components/shared/Input";
import { Textarea } from "@/components/shared/Textarea";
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
    if (res.requiresReauth) return setPendingRetry(() => () => handleCreateYear(e));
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
    if (res.requiresReauth) return setPendingRetry(() => () => handleClose(periodId));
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
    if (res.requiresReauth) return setPendingRetry(() => () => handleConfirmReopen(e));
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
        breadcrumb={[
          { label: "Ringkasan", href: "/admin" },
          { label: "Keuangan", href: "/admin/keuangan/transaksi" },
          { label: "Tahun & Periode" },
        ]}
        title="Tahun Buku & Periode Akuntansi"
        description="Penutupan dan pembukaan kembali periode wajib re-autentikasi 2FA; jurnal ke periode CLOSED ditolak trigger basis data."
        icon={<CalendarRange className="h-5 w-5" aria-hidden="true" />}
        actions={
          canClose ? (
            <form
              onSubmit={(e) => void handleCreateYear(e)}
              className="flex items-center gap-2"
            >
              <div className="w-24">
                <Input
                  type="number"
                  min={2020}
                  max={2099}
                  aria-label="Tahun buku baru"
                  value={newYear}
                  onChange={(e) => setNewYear(e.target.value)}
                  className="font-mono"
                />
              </div>
              <Button type="submit" size="sm" isLoading={busy}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Buat Tahun Buku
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
          className="space-y-3 rounded-lg border border-border bg-card p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">
              Tahun Buku {fy.code} ({fy.startDate} s.d. {fy.endDate})
            </h2>
            <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary">
              {fy.status}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {fy.periods.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-md border border-border p-3 text-xs"
              >
                <div>
                  <div className="flex items-center justify-between font-semibold">
                    <span>Periode {String(p.periodNo).padStart(2, "0")}</span>
                    <span
                      className={p.status === "OPEN" ? "text-primary" : "text-danger"}
                    >
                      {p.status}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-muted-foreground">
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
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      Tutup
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
                      <LockOpen className="h-3 w-3" aria-hidden="true" />
                      Buka Kembali
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <PeriodLogsTable logs={logs} />

      <Dialog
        open={Boolean(reopenTargetId)}
        onOpenChange={(open) => {
          if (!open) setReopenTargetId(null);
        }}
        title="Buka Kembali Periode Akuntansi"
        description="Alasan wajib diisi (minimal 10 karakter) dan tercatat permanen di period_status_log."
      >
        <form onSubmit={(e) => void handleConfirmReopen(e)} className="space-y-4">
          <Textarea
            label="Alasan Pembukaan Kembali"
            required
            minLength={10}
            rows={3}
            aria-label="Alasan pembukaan kembali periode"
            placeholder="Contoh: Koreksi pencatatan kuitansi termin yang terlambat..."
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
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
      </Dialog>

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

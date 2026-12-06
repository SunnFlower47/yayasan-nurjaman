"use client";

import React, { useState } from "react";
import { Briefcase, Plus } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Select } from "@/components/shared/Select";
import { DatePicker } from "@/components/shared/DatePicker";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";
import { Alert } from "@/components/shared/Alert";
import {
  addPositionHistoryAction,
  endPositionHistoryAction,
} from "../actions/member-positions.action";
import type { MemberPositionHistoryItem, MemberPositionItem } from "../types";

interface MemberPositionHistoryPanelProps {
  memberId: string;
  history: MemberPositionHistoryItem[];
  positions: MemberPositionItem[];
  canUpdate: boolean;
  onUpdated: () => void;
}

const HISTORY_COLUMNS: ColumnDef<MemberPositionHistoryItem>[] = [
  {
    key: "positionName",
    header: "Jabatan",
    render: (h) => <span className="font-medium text-foreground">{h.positionName}</span>,
  },
  {
    key: "startDate",
    header: "Mulai",
    render: (h) => (
      <span className="font-mono text-xs tabular-nums text-foreground">
        {new Date(h.startDate).toLocaleDateString("id-ID")}
      </span>
    ),
  },
  {
    key: "endDate",
    header: "Berakhir",
    render: (h) =>
      h.endDate ? (
        <span className="font-mono text-xs tabular-nums text-foreground">
          {new Date(h.endDate).toLocaleDateString("id-ID")}
        </span>
      ) : (
        <StatusBadge variant="success">Aktif Menjabat</StatusBadge>
      ),
  },
  {
    key: "decreeRef",
    header: "Nomor SK",
    render: (h) => (
      <span className="font-mono text-xs text-muted-foreground">
        {h.decreeRef ?? "-"}
      </span>
    ),
  },
];

export function MemberPositionHistoryPanel({
  memberId,
  history,
  positions,
  canUpdate,
  onUpdated,
}: MemberPositionHistoryPanelProps) {
  const activePositions = positions.filter((p) => p.isActive);
  const [positionId, setPositionId] = useState(activePositions[0]?.id ?? "");
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState("");
  const [decreeRef, setDecreeRef] = useState("");
  const [endDateTarget, setEndDateTarget] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "danger";
    text: string;
  } | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await addPositionHistoryAction({
      memberId,
      positionId,
      startDate,
      endDate: endDate || undefined,
      decreeRef: decreeRef || undefined,
    });
    setBusy(false);
    if (!res.success) {
      setFeedback({
        variant: "danger",
        text: res.error ?? "Gagal menambah riwayat jabatan.",
      });
      return;
    }
    setEndDate("");
    setDecreeRef("");
    setFeedback({ variant: "success", text: "Periode jabatan berhasil ditambahkan." });
    onUpdated();
  }

  async function handleEnd(historyId: string) {
    setBusy(true);
    setFeedback(null);
    const res = await endPositionHistoryAction({
      historyId,
      memberId,
      endDate: endDateTarget,
    });
    setBusy(false);
    if (!res.success) {
      setFeedback({ variant: "danger", text: res.error ?? "Gagal mengakhiri jabatan." });
      return;
    }
    setFeedback({ variant: "success", text: "Masa jabatan ditandai selesai." });
    onUpdated();
  }

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-6">
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <Briefcase className="h-4 w-4 text-primary-800" aria-hidden="true" />
        <h2 className="text-base font-semibold text-foreground">
          Riwayat Jabatan Pengurus
        </h2>
      </div>

      {feedback && <Alert variant={feedback.variant}>{feedback.text}</Alert>}

      <DataTable
        columns={HISTORY_COLUMNS}
        data={history}
        keyExtractor={(h) => h.id}
        density="dense"
        emptyMessage="Belum ada riwayat jabatan."
        rowActions={
          canUpdate
            ? (h) =>
                !h.endDate ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => void handleEnd(h.id)}
                  >
                    Akhiri ({endDateTarget})
                  </Button>
                ) : null
            : undefined
        }
      />

      {canUpdate && (
        <form
          onSubmit={handleAdd}
          className="bg-neutral-50/70 space-y-3 rounded-lg border border-border p-4"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Tambah Periode Jabatan
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <Select
              label="Pilih Jabatan"
              ariaLabel="Pilih jabatan"
              value={positionId}
              onValueChange={setPositionId}
              options={activePositions.map((p) => ({ value: p.id, label: p.name }))}
            />
            <DatePicker
              label="Tanggal Mulai"
              value={startDate}
              onChange={setStartDate}
              required
            />
            <DatePicker
              label="Tanggal Selesai (Opsional)"
              value={endDate}
              onChange={setEndDate}
            />
            <Input
              label="Nomor SK"
              placeholder="SK-01/YNBP/..."
              value={decreeRef}
              onChange={(e) => setDecreeRef(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
            <div className="w-56">
              <DatePicker
                label="Tanggal akhiri jabatan aktif"
                value={endDateTarget}
                onChange={setEndDateTarget}
              />
            </div>
            <Button type="submit" size="sm" isLoading={busy} disabled={!positionId}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Jabatan
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { Briefcase, Plus } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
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
    <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-6">
      <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
        <Briefcase className="h-4 w-4 text-emerald-800" />
        <h2 className="text-base font-semibold text-stone-900">
          Riwayat Jabatan Pengurus
        </h2>
      </div>

      {feedback && <Alert variant={feedback.variant}>{feedback.text}</Alert>}

      <div className="overflow-x-auto rounded-lg border border-stone-200">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
            <tr>
              <th className="px-4 py-2.5">Jabatan</th>
              <th className="px-4 py-2.5">Mulai</th>
              <th className="px-4 py-2.5">Berakhir</th>
              <th className="px-4 py-2.5">Nomor SK</th>
              <th className="px-4 py-2.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {history.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-4 text-center text-stone-500">
                  Belum ada riwayat jabatan.
                </td>
              </tr>
            ) : (
              history.map((h) => (
                <tr key={h.id}>
                  <td className="px-4 py-2.5 font-medium text-stone-900">
                    {h.positionName}
                  </td>
                  <td className="px-4 py-2.5 text-stone-700">
                    {new Date(h.startDate).toLocaleDateString("id-ID")}
                  </td>
                  <td className="px-4 py-2.5 text-stone-700">
                    {h.endDate ? (
                      new Date(h.endDate).toLocaleDateString("id-ID")
                    ) : (
                      <span className="font-semibold text-emerald-800">
                        Aktif Menjabat
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-stone-600">
                    {h.decreeRef ?? "-"}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {canUpdate && !h.endDate && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleEnd(h.id)}
                        className="font-semibold text-amber-800 hover:underline"
                      >
                        Akhiri ({endDateTarget})
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {canUpdate && (
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-lg border border-stone-200 bg-stone-50 p-4"
        >
          <p className="text-xs font-semibold text-stone-700">Tambah Periode Jabatan</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select
              aria-label="Pilih jabatan"
              value={positionId}
              onChange={(e) => setPositionId(e.target.value)}
              className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              {activePositions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <Input
              label="Tanggal Mulai"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
            <Input
              label="Tanggal Selesai (Opsional)"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
            <Input
              label="Nomor SK"
              placeholder="SK-01/YNBP/..."
              value={decreeRef}
              onChange={(e) => setDecreeRef(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs text-stone-600">
              Tanggal akhiri jabatan aktif:
              <input
                type="date"
                value={endDateTarget}
                onChange={(e) => setEndDateTarget(e.target.value)}
                className="rounded border border-stone-300 bg-white px-2 py-1 text-xs"
              />
            </label>
            <Button type="submit" size="sm" isLoading={busy} disabled={!positionId}>
              <Plus className="h-4 w-4" /> Tambah Jabatan
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

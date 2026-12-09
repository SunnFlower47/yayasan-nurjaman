"use client";

import React from "react";
import type { PeriodLogItem } from "../types";

export function PeriodLogsTable({ logs }: { logs: PeriodLogItem[] }) {
  return (
    <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-stone-900">
        Riwayat Status Periode (Append-Only)
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 text-stone-500">
            <tr>
              <th className="py-2 pr-3">Waktu</th>
              <th className="py-2 pr-3">Periode</th>
              <th className="py-2 pr-3">Aksi</th>
              <th className="py-2 pr-3">Pelaku</th>
              <th className="py-2">Alasan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="py-2 pr-3 font-mono">{l.performedAt.slice(0, 19)}</td>
                <td className="py-2 pr-3 font-mono">
                  {l.fiscalYearCode}-{String(l.periodNo).padStart(2, "0")}
                </td>
                <td className="py-2 pr-3 font-semibold">{l.action}</td>
                <td className="py-2 pr-3">{l.performedByName}</td>
                <td className="py-2">{l.reason ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

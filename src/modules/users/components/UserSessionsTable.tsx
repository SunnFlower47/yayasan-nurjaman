"use client";

import React from "react";
import type { ActiveSessionSummary } from "@/modules/auth";

interface UserSessionsTableProps {
  sessions: ActiveSessionSummary[];
  canRevoke: boolean;
  busy: boolean;
  onRevokeSingle: (sessionId: string) => void;
}

export function UserSessionsTable({
  sessions,
  canRevoke,
  busy,
  onRevokeSingle,
}: UserSessionsTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-stone-200">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
          <tr>
            <th className="px-4 py-2.5">Aktivitas Terakhir</th>
            <th className="px-4 py-2.5">Alamat IP</th>
            <th className="px-4 py-2.5">Perangkat / User Agent</th>
            <th className="px-4 py-2.5 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {sessions.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-4 py-4 text-center text-stone-500">
                Tidak ada sesi login yang sedang aktif.
              </td>
            </tr>
          ) : (
            sessions.map((s) => (
              <tr key={s.id}>
                <td className="whitespace-nowrap px-4 py-2.5 text-stone-800">
                  {new Date(s.lastSeenAt).toLocaleString("id-ID")}
                </td>
                <td className="px-4 py-2.5 font-mono text-stone-600">{s.ip || "-"}</td>
                <td className="max-w-xs truncate px-4 py-2.5 text-stone-600">
                  {s.userAgent || "-"}
                </td>
                <td className="px-4 py-2.5 text-right">
                  {canRevoke && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onRevokeSingle(s.id)}
                      className="font-medium text-red-700 hover:underline"
                    >
                      Cabut
                    </button>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

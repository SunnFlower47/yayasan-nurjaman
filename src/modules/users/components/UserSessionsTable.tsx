"use client";

import React from "react";
import type { ActiveSessionSummary } from "@/modules/auth";
import { Button } from "@/components/shared/Button";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";

interface UserSessionsTableProps {
  sessions: ActiveSessionSummary[];
  canRevoke: boolean;
  busy: boolean;
  onRevokeSingle: (sessionId: string) => void;
}

const SESSION_COLUMNS: ColumnDef<ActiveSessionSummary>[] = [
  {
    key: "lastSeenAt",
    header: "Aktivitas Terakhir",
    render: (s) => (
      <span className="whitespace-nowrap font-mono text-xs tabular-nums text-foreground">
        {new Date(s.lastSeenAt).toLocaleString("id-ID")}
      </span>
    ),
  },
  {
    key: "ip",
    header: "Alamat IP",
    render: (s) => (
      <span className="font-mono text-xs tabular-nums text-muted-foreground">
        {s.ip || "-"}
      </span>
    ),
  },
  {
    key: "userAgent",
    header: "Perangkat / User Agent",
    render: (s) => (
      <span className="block max-w-xs truncate text-xs text-muted-foreground">
        {s.userAgent || "-"}
      </span>
    ),
  },
];

export function UserSessionsTable({
  sessions,
  canRevoke,
  busy,
  onRevokeSingle,
}: UserSessionsTableProps) {
  return (
    <DataTable
      columns={SESSION_COLUMNS}
      data={sessions}
      keyExtractor={(s) => s.id}
      density="dense"
      emptyMessage="Tidak ada sesi login yang sedang aktif."
      rowActions={
        canRevoke
          ? (s) => (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => onRevokeSingle(s.id)}
                className="text-red-700 hover:bg-red-50 hover:text-red-800"
              >
                Cabut
              </Button>
            )
          : undefined
      }
    />
  );
}

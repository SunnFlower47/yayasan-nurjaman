"use client";

import { useState } from "react";
import Link from "next/link";
import { Filter } from "lucide-react";
import { Input } from "@/components/shared/Input";
import { DatePicker } from "@/components/shared/DatePicker";
import { Button, getButtonClasses } from "@/components/shared/Button";

interface AuditFilterToolbarProps {
  action?: string | undefined;
  startDate?: string | undefined;
  endDate?: string | undefined;
  hasFilter: boolean;
}

export function AuditFilterToolbar({
  action: initialAction,
  startDate: initialStart,
  endDate: initialEnd,
  hasFilter,
}: AuditFilterToolbarProps) {
  const [action, setAction] = useState(initialAction ?? "");
  const [startDate, setStartDate] = useState(initialStart ?? "");
  const [endDate, setEndDate] = useState(initialEnd ?? "");

  return (
    <form
      method="GET"
      className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-4"
    >
      <div className="min-w-[200px] flex-1">
        <Input
          id="action"
          name="action"
          label="Filter Aksi"
          value={action}
          onChange={(e) => setAction(e.target.value)}
          placeholder="Contoh: auth.change_password"
        />
      </div>

      <div className="w-full sm:w-44">
        <DatePicker
          id="startDate"
          name="startDate"
          label="Dari Tanggal"
          value={startDate}
          onChange={setStartDate}
        />
      </div>

      <div className="w-full sm:w-44">
        <DatePicker
          id="endDate"
          name="endDate"
          label="Sampai Tanggal"
          value={endDate}
          onChange={setEndDate}
        />
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit" variant="primary" size="md">
          <Filter className="h-4 w-4" aria-hidden="true" />
          <span>Saring</span>
        </Button>
        {hasFilter && (
          <Link
            href="/admin/audit"
            className={getButtonClasses({ variant: "outline", size: "md" })}
          >
            Reset
          </Link>
        )}
      </div>
    </form>
  );
}

"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Pencil, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Select } from "@/components/shared/Select";
import { Checkbox } from "@/components/shared/Checkbox";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";
import { Alert } from "@/components/shared/Alert";
import { useToast } from "@/components/shared/Toast";
import { upsertPositionAction } from "../actions/member-positions.action";
import type { MemberPositionItem, PositionCategoryType } from "../types";

interface PositionsManagerViewProps {
  positions: MemberPositionItem[];
}

const CATEGORY_OPTIONS = [
  { value: "PEMBINA", label: "Pembina" },
  { value: "PENGURUS", label: "Pengurus" },
  { value: "PENGAWAS", label: "Pengawas" },
  { value: "ANGGOTA", label: "Anggota" },
  { value: "LAINNYA", label: "Lainnya" },
];

export function PositionsManagerView({ positions }: PositionsManagerViewProps) {
  const router = useRouter();
  const { notify } = useToast();
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<PositionCategoryType>("PENGURUS");
  const [sortOrder, setSortOrder] = useState(100);
  const [showInStructure, setShowInStructure] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "danger";
    text: string;
  } | null>(null);

  function loadForEdit(p: MemberPositionItem) {
    setEditingId(p.id);
    setCode(p.code);
    setName(p.name);
    setCategory(p.category);
    setSortOrder(p.sortOrder);
    setShowInStructure(p.showInStructure);
    setIsActive(p.isActive);
  }

  function resetForm() {
    setEditingId(undefined);
    setCode("");
    setName("");
    setCategory("PENGURUS");
    setSortOrder(100);
    setShowInStructure(true);
    setIsActive(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const res = await upsertPositionAction({
      ...(editingId ? { id: editingId } : {}),
      code,
      name,
      category,
      sortOrder,
      showInStructure,
      isActive,
    });
    setSaving(false);
    if (!res.success) {
      setFeedback({ variant: "danger", text: res.error ?? "Gagal menyimpan jabatan." });
      return;
    }
    const okMsg = `Jabatan "${res.data?.name}" berhasil disimpan.`;
    setFeedback({ variant: "success", text: okMsg });
    notify({ title: "Jabatan Disimpan", description: okMsg, variant: "success" });
    resetForm();
    router.refresh();
  }

  const columns: ColumnDef<MemberPositionItem>[] = [
    {
      key: "sortOrder",
      header: "Urut",
      render: (p) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {p.sortOrder}
        </span>
      ),
    },
    {
      key: "code",
      header: "Kode",
      render: (p) => <span className="font-mono text-xs text-foreground">{p.code}</span>,
    },
    {
      key: "name",
      header: "Nama Jabatan",
      render: (p) => <span className="font-semibold text-foreground">{p.name}</span>,
    },
    {
      key: "category",
      header: "Kategori",
      render: (p) => <StatusBadge variant="primary">{p.category}</StatusBadge>,
    },
    {
      key: "status",
      header: "Status",
      render: (p) => (
        <StatusBadge variant={p.isActive ? "success" : "neutral"}>
          {p.isActive ? "Aktif" : "Nonaktif"}
        </StatusBadge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: "Ringkasan", href: "/admin" }, { label: "Master Jabatan" }]}
        title="Master Jabatan Yayasan"
        description="Kelola daftar jabatan kepengurusan dan keanggotaan internal."
        icon={<Briefcase className="h-5 w-5" aria-hidden="true" />}
      />

      {feedback && <Alert variant={feedback.variant}>{feedback.text}</Alert>}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-lg border border-border bg-card p-6"
      >
        <h2 className="text-sm font-semibold text-foreground">
          {editingId ? "Ubah Jabatan" : "Tambah Jabatan Baru"}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Input
            label="Kode Unik"
            placeholder="KOORDINATOR_PROGRAM"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          <Input
            label="Nama Jabatan"
            placeholder="Koordinator Program"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Select
            label="Kategori"
            value={category}
            onValueChange={(val) => setCategory(val as PositionCategoryType)}
            options={CATEGORY_OPTIONS}
          />
          <Input
            label="Urutan Tampilan"
            type="number"
            value={String(sortOrder)}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            required
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
          <div className="flex flex-wrap gap-6">
            <Checkbox
              label="Tampil di struktur pengurus"
              checked={showInStructure}
              onCheckedChange={setShowInStructure}
            />
            <Checkbox
              label="Status Aktif"
              checked={isActive}
              onCheckedChange={setIsActive}
            />
          </div>
          <div className="flex gap-2">
            {editingId && (
              <Button type="button" variant="outline" size="sm" onClick={resetForm}>
                Batal Ubah
              </Button>
            )}
            <Button type="submit" size="sm" isLoading={saving}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Simpan Jabatan
            </Button>
          </div>
        </div>
      </form>

      <DataTable
        columns={columns}
        data={positions}
        keyExtractor={(p) => p.id}
        density="dense"
        densityToggleable
        emptyTitle="Belum Ada Master Jabatan"
        emptyMessage="Tambahkan jabatan yayasan menggunakan formulir di atas."
        rowActions={(p) => (
          <Button type="button" variant="ghost" size="sm" onClick={() => loadForEdit(p)}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Ubah
          </Button>
        )}
      />
    </div>
  );
}

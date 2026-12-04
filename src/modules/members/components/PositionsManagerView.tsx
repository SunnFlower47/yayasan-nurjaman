"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { Alert } from "@/components/shared/Alert";
import { upsertPositionAction } from "../actions/member-positions.action";
import type { MemberPositionItem, PositionCategoryType } from "../types";

interface PositionsManagerViewProps {
  positions: MemberPositionItem[];
}

export function PositionsManagerView({ positions }: PositionsManagerViewProps) {
  const router = useRouter();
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
    setFeedback({
      variant: "success",
      text: `Jabatan "${res.data?.name}" berhasil disimpan.`,
    });
    resetForm();
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Master Jabatan Yayasan"
        description="Kelola daftar jabatan kepengurusan dan keanggotaan internal."
        icon={<Briefcase className="h-5 w-5" />}
      />

      {feedback && <Alert variant={feedback.variant}>{feedback.text}</Alert>}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-stone-200 bg-white p-6"
      >
        <h2 className="text-sm font-semibold text-stone-900">
          {editingId ? "Ubah Jabatan" : "Tambah Jabatan Baru"}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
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
          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700">
              Kategori
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PositionCategoryType)}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              <option value="PEMBINA">Pembina</option>
              <option value="PENGURUS">Pengurus</option>
              <option value="PENGAWAS">Pengawas</option>
              <option value="ANGGOTA">Anggota</option>
              <option value="LAINNYA">Lainnya</option>
            </select>
          </div>
          <Input
            label="Urutan Tampilan"
            type="number"
            value={String(sortOrder)}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            required
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-4 text-xs text-stone-700">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={showInStructure}
                onChange={(e) => setShowInStructure(e.target.checked)}
              />
              Tampil di struktur pengurus
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Status Aktif
            </label>
          </div>
          <div className="flex gap-2">
            {editingId && (
              <Button type="button" variant="outline" size="sm" onClick={resetForm}>
                Batal Ubah
              </Button>
            )}
            <Button type="submit" size="sm" isLoading={saving}>
              <Plus className="h-4 w-4" /> Simpan Jabatan
            </Button>
          </div>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
            <tr>
              <th className="px-4 py-3">Urut</th>
              <th className="px-4 py-3">Kode</th>
              <th className="px-4 py-3">Nama Jabatan</th>
              <th className="px-4 py-3">Kategori</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {positions.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-2.5 tabular-nums text-stone-600">{p.sortOrder}</td>
                <td className="px-4 py-2.5 font-mono text-stone-800">{p.code}</td>
                <td className="px-4 py-2.5 font-semibold text-stone-900">{p.name}</td>
                <td className="px-4 py-2.5 text-stone-600">{p.category}</td>
                <td className="px-4 py-2.5">{p.isActive ? "Aktif" : "Nonaktif"}</td>
                <td className="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => loadForEdit(p)}
                    className="font-semibold text-emerald-800 hover:underline"
                  >
                    Ubah
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

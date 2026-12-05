"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { deletePartyAction, upsertPartyAction } from "../actions/party-category.action";
import type { PartyItem } from "../types";

export function PartiesManagerView({
  parties,
  canManage,
}: {
  parties: PartyItem[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [isDonor, setIsDonor] = useState(true);
  const [isVendor, setIsVendor] = useState(false);
  const [isBeneficiary, setIsBeneficiary] = useState(false);
  const [taxId, setTaxId] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await upsertPartyAction({
      name,
      isDonor,
      isVendor,
      isBeneficiary,
      taxId: taxId || null,
      phone: phone || null,
    });
    setBusy(false);
    setMsg({
      ok: res.success,
      text: res.success
        ? "Data pihak berhasil disimpan (NPWP/NIK terenkripsi)."
        : (res.error ?? "Gagal menyimpan pihak."),
    });
    if (res.success) {
      setName("");
      setTaxId("");
      setPhone("");
      router.refresh();
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    const res = await deletePartyAction(id);
    setBusy(false);
    if (res.success) router.refresh();
    else setMsg({ ok: false, text: res.error ?? "Gagal menghapus pihak." });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Daftar Pihak Terkait (Donatur, Vendor, Penerima)"
        description="NPWP/NIK dienkripsi AES-256-GCM saat disimpan dan hanya ditampilkan dalam bentuk tersamar."
      />
      {msg && <Alert variant={msg.ok ? "success" : "danger"}>{msg.text}</Alert>}

      {canManage && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-6"
        >
          <label className="text-xs font-medium text-stone-700 sm:col-span-2">
            Nama Lengkap / Badan
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            />
          </label>
          <label className="text-xs font-medium text-stone-700">
            NPWP / NIK (Opsional)
            <input
              value={taxId}
              onChange={(e) => setTaxId(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            />
          </label>
          <label className="text-xs font-medium text-stone-700">
            No. Telepon
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            />
          </label>
          <div className="flex flex-col justify-center gap-1 text-xs text-stone-700">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isDonor}
                onChange={(e) => setIsDonor(e.target.checked)}
              />
              Donatur
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isVendor}
                onChange={(e) => setIsVendor(e.target.checked)}
              />
              Vendor / Rekanan
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isBeneficiary}
                onChange={(e) => setIsBeneficiary(e.target.checked)}
              />
              Penerima Manfaat
            </label>
          </div>
          <div className="flex items-end justify-end">
            <Button type="submit" disabled={busy}>
              Tambah Pihak
            </Button>
          </div>
        </form>
      )}

      {parties.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
          <Users className="mx-auto mb-2 h-6 w-6 text-stone-400" />
          Belum ada pihak terdaftar. Tambahkan donatur, vendor, atau penerima manfaat
          untuk pelacakan transaksi.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs text-stone-600">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">NPWP / NIK (Samaran)</th>
                <th className="px-4 py-3">Kontak</th>
                {canManage && <th className="px-4 py-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {parties.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium text-stone-900">{p.name}</td>
                  <td className="px-4 py-3 text-xs text-stone-600">
                    {[
                      p.isDonor && "Donatur",
                      p.isVendor && "Vendor",
                      p.isBeneficiary && "Penerima",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-stone-600">
                    {p.taxIdMask ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-600">{p.phone ?? "-"}</td>
                  {canManage && (
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete(p.id)}
                        className="rounded border border-stone-200 p-1.5 text-stone-600 hover:bg-rose-50 hover:text-rose-700"
                        aria-label={`Hapus ${p.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

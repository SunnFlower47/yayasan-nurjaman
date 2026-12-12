"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { Checkbox } from "@/components/shared/Checkbox";
import { Input } from "@/components/shared/Input";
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
        breadcrumb={[
          { label: "Ringkasan", href: "/admin" },
          { label: "Keuangan", href: "/admin/keuangan/transaksi" },
          { label: "Pihak Terkait" },
        ]}
        title="Daftar Pihak Terkait (Donatur, Vendor, Penerima)"
        description="NPWP/NIK dienkripsi AES-256-GCM saat disimpan dan hanya ditampilkan dalam bentuk tersamar."
        icon={<Users className="h-5 w-5" aria-hidden="true" />}
      />
      {msg && <Alert variant={msg.ok ? "success" : "danger"}>{msg.text}</Alert>}

      {canManage && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 items-end gap-4 rounded-lg border border-border bg-card p-5 sm:grid-cols-6"
        >
          <div className="sm:col-span-2">
            <Input
              label="Nama Lengkap / Badan"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <Input
            label="NPWP / NIK (Opsional)"
            value={taxId}
            onChange={(e) => setTaxId(e.target.value)}
          />
          <Input
            label="No. Telepon"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <div className="flex flex-col gap-1.5">
            <Checkbox checked={isDonor} onCheckedChange={setIsDonor} label="Donatur" />
            <Checkbox
              checked={isVendor}
              onCheckedChange={setIsVendor}
              label="Vendor / Rekanan"
            />
            <Checkbox
              checked={isBeneficiary}
              onCheckedChange={setIsBeneficiary}
              label="Penerima Manfaat"
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" isLoading={busy}>
              Tambah Pihak
            </Button>
          </div>
        </form>
      )}

      {parties.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          <Users
            className="mx-auto mb-2 h-6 w-6 text-muted-foreground"
            aria-hidden="true"
          />
          Belum ada pihak terdaftar. Tambahkan donatur, vendor, atau penerima manfaat
          untuk pelacakan transaksi.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/60 border-b border-border text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">NPWP / NIK (Samaran)</th>
                <th className="px-4 py-3">Kontak</th>
                {canManage && <th className="px-4 py-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {parties.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium text-foreground">{p.name}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {[
                      p.isDonor && "Donatur",
                      p.isVendor && "Vendor",
                      p.isBeneficiary && "Penerima",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {p.taxIdMask ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {p.phone ?? "-"}
                  </td>
                  {canManage && (
                    <td className="px-4 py-3 text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => handleDelete(p.id)}
                        aria-label={`Hapus ${p.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-danger" aria-hidden="true" />
                      </Button>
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

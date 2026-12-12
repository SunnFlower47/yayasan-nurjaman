"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Tags } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { Input } from "@/components/shared/Input";
import { Select } from "@/components/shared/Select";
import { upsertCategoryAction } from "../actions/party-category.action";
import type {
  ChartOfAccountItem,
  NetAssetClassValue,
  TransactionCategoryItem,
  TransactionCategoryTypeValue,
} from "../types";

export function CategoriesManagerView({
  categories,
  accounts,
  canManage,
}: {
  categories: TransactionCategoryItem[];
  accounts: ChartOfAccountItem[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [type, setType] = useState<TransactionCategoryTypeValue>("EXPENSE");
  const [name, setName] = useState("");
  const [accountId, setAccountId] = useState("");
  const [defaultNac, setDefaultNac] = useState<NetAssetClassValue>("WITHOUT_RESTRICTION");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const eligibleAccounts = accounts.filter(
    (a) =>
      a.isActive && a.isPostable && a.type === (type === "INCOME" ? "REVENUE" : "EXPENSE")
  );

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await upsertCategoryAction({
      type,
      name,
      accountId,
      defaultNetAssetClass: defaultNac,
    });
    setBusy(false);
    setMsg({
      ok: res.success,
      text: res.success
        ? "Kategori transaksi berhasil disimpan."
        : (res.error ?? "Gagal menyimpan kategori."),
    });
    if (res.success) {
      setName("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={[
          { label: "Ringkasan", href: "/admin" },
          { label: "Keuangan", href: "/admin/keuangan/transaksi" },
          { label: "Kategori" },
        ]}
        title="Kategori Transaksi Operasional"
        description="Memetakan jenis transaksi pemasukan/pengeluaran ke akun COA dan default kelas aset neto ISAK 35."
        icon={<Tags className="h-5 w-5" aria-hidden="true" />}
      />
      {msg && <Alert variant={msg.ok ? "success" : "danger"}>{msg.text}</Alert>}

      {canManage && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 items-end gap-4 rounded-lg border border-border bg-card p-5 sm:grid-cols-5"
        >
          <Select
            label="Jenis"
            value={type}
            onValueChange={(v) => {
              setType(v as TransactionCategoryTypeValue);
              setAccountId("");
            }}
            options={[
              { value: "INCOME", label: "Pemasukan" },
              { value: "EXPENSE", label: "Pengeluaran" },
            ]}
          />
          <Input
            label="Nama Kategori"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Select
            label={`Akun COA (${type === "INCOME" ? "REVENUE" : "EXPENSE"})`}
            value={accountId}
            onValueChange={setAccountId}
            options={[
              { value: "", label: "-- Pilih Akun COA --" },
              ...eligibleAccounts.map((a) => ({
                value: a.id,
                label: `${a.code} — ${a.name}`,
              })),
            ]}
          />
          <Select
            label="Default Aset Neto"
            value={defaultNac}
            onValueChange={(v) => setDefaultNac(v as NetAssetClassValue)}
            options={[
              { value: "WITHOUT_RESTRICTION", label: "Tanpa Pembatasan" },
              { value: "WITH_RESTRICTION", label: "Dengan Pembatasan" },
            ]}
          />
          <div className="flex justify-end">
            <Button type="submit" isLoading={busy}>
              Tambah Kategori
            </Button>
          </div>
        </form>
      )}

      {categories.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          <Tags
            className="mx-auto mb-2 h-6 w-6 text-muted-foreground"
            aria-hidden="true"
          />
          Belum ada kategori. Tambahkan kategori pemasukan/pengeluaran yang dipetakan ke
          COA.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/60 border-b border-border text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Jenis</th>
                <th className="px-4 py-3">Nama Kategori</th>
                <th className="px-4 py-3">Akun COA</th>
                <th className="px-4 py-3">Default Aset Neto</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 text-xs font-semibold">{c.type}</td>
                  <td className="px-4 py-3 font-medium text-foreground">{c.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {c.accountCode} — {c.accountName}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {c.defaultNetAssetClass ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {c.isActive ? "Aktif" : "Nonaktif"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

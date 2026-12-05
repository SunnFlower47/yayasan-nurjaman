"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Tags } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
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
        title="Kategori Transaksi Operasional"
        description="Memetakan jenis transaksi pemasukan/pengeluaran ke akun COA dan default kelas aset neto ISAK 35."
      />
      {msg && <Alert variant={msg.ok ? "success" : "danger"}>{msg.text}</Alert>}

      {canManage && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-5"
        >
          <label className="text-xs font-medium text-stone-700">
            Jenis
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value as TransactionCategoryTypeValue);
                setAccountId("");
              }}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            >
              <option value="INCOME">Pemasukan</option>
              <option value="EXPENSE">Pengeluaran</option>
            </select>
          </label>
          <label className="text-xs font-medium text-stone-700">
            Nama Kategori
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            />
          </label>
          <label className="text-xs font-medium text-stone-700">
            Akun COA ({type === "INCOME" ? "REVENUE" : "EXPENSE"})
            <select
              required
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            >
              <option value="">-- Pilih Akun COA --</option>
              {eligibleAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} — {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-stone-700">
            Default Aset Neto
            <select
              value={defaultNac}
              onChange={(e) => setDefaultNac(e.target.value as NetAssetClassValue)}
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
            >
              <option value="WITHOUT_RESTRICTION">Tanpa Pembatasan</option>
              <option value="WITH_RESTRICTION">Dengan Pembatasan</option>
            </select>
          </label>
          <div className="flex items-end justify-end">
            <Button type="submit" disabled={busy}>
              Tambah Kategori
            </Button>
          </div>
        </form>
      )}

      {categories.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
          <Tags className="mx-auto mb-2 h-6 w-6 text-stone-400" />
          Belum ada kategori. Tambahkan kategori pemasukan/pengeluaran yang dipetakan ke
          COA.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs text-stone-600">
              <tr>
                <th className="px-4 py-3">Jenis</th>
                <th className="px-4 py-3">Nama Kategori</th>
                <th className="px-4 py-3">Akun COA</th>
                <th className="px-4 py-3">Default Aset Neto</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 text-xs font-semibold">{c.type}</td>
                  <td className="px-4 py-3 font-medium text-stone-900">{c.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-stone-700">
                    {c.accountCode} — {c.accountName}
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-600">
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

"use client";

import React, { useMemo, useState } from "react";
import { IdCard, Settings } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Input } from "@/components/shared/Input";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { updateKtaFormatAction } from "../actions/settings.action";
import {
  ALLOWED_KTA_TOKENS,
  formatKtaNumber,
  ktaNumberFormatSchema,
  type KtaFormatWithSequence,
} from "../schemas/kta-format.schema";

interface SystemSettingsViewProps {
  initialKtaFormat: KtaFormatWithSequence;
  canManage: boolean;
}

export function SystemSettingsView({
  initialKtaFormat,
  canManage,
}: SystemSettingsViewProps) {
  const [template, setTemplate] = useState(initialKtaFormat.config.template);
  const [prefix, setPrefix] = useState(initialKtaFormat.config.prefix);
  const [padLength, setPadLength] = useState(String(initialKtaFormat.config.padLength));
  const [resetYearly, setResetYearly] = useState(initialKtaFormat.config.resetYearly);
  const [nextSeq, setNextSeq] = useState(initialKtaFormat.currentNextValue);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const preview = useMemo(() => {
    const parsed = ktaNumberFormatSchema.safeParse({
      template,
      prefix,
      padLength: Number(padLength),
      resetYearly,
    });
    if (!parsed.success) {
      return { valid: false, value: "-", reason: parsed.error.issues[0]?.message ?? "" };
    }
    return { valid: true, value: formatKtaNumber(parsed.data, nextSeq), reason: "" };
  }, [template, prefix, padLength, resetYearly, nextSeq]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await updateKtaFormatAction({
      template,
      prefix,
      padLength: Number(padLength),
      resetYearly,
    });
    setBusy(false);
    if (!res.success || !res.data) {
      setFeedback({ ok: false, msg: res.error ?? "Gagal menyimpan pengaturan." });
      return;
    }
    setNextSeq(res.data.currentNextValue);
    setFeedback({ ok: true, msg: "Format nomor KTA otomatis berhasil disimpan." });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Sistem"
        description="Konfigurasi format penomoran otomatis dan parameter operasional yayasan."
        icon={<Settings className="h-5 w-5" />}
      />

      {feedback && (
        <Alert variant={feedback.ok ? "success" : "danger"}>{feedback.msg}</Alert>
      )}

      <section className="rounded-xl border border-stone-200 bg-white p-6">
        <div className="mb-4 flex items-center gap-2 border-b border-stone-100 pb-3">
          <IdCard className="h-5 w-5 text-emerald-800" />
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Format Nomor KTA Otomatis
            </h2>
            <p className="text-xs text-stone-500">
              Dipakai otomatis saat pengurus menerbitkan KTA tanpa mengisi nomor manual.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Templat Format Nomor KTA"
              name="template"
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              disabled={!canManage || busy}
              required
            />
            <Input
              label="Prefix ({PREFIX})"
              name="prefix"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              disabled={!canManage || busy}
              required
            />
            <Input
              label="Jumlah Digit Urut ({SEQ})"
              name="padLength"
              type="number"
              min={3}
              max={8}
              value={padLength}
              onChange={(e) => setPadLength(e.target.value)}
              disabled={!canManage || busy}
              required
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-stone-50 px-4 py-3 text-sm">
            <label className="flex items-center gap-2 text-stone-700">
              <input
                type="checkbox"
                checked={resetYearly}
                onChange={(e) => setResetYearly(e.target.checked)}
                disabled={!canManage || busy}
                className="rounded border-stone-300"
              />
              Reset nomor urut setiap pergantian tahun ({new Date().getUTCFullYear()})
            </label>
            <div className="text-right">
              <span className="text-xs text-stone-500">Pratinjau nomor berikutnya: </span>
              <span className="font-mono font-semibold text-emerald-800">
                {preview.value}
              </span>
            </div>
          </div>

          {!preview.valid && (
            <p className="text-xs font-medium text-red-700">{preview.reason}</p>
          )}

          <p className="text-xs text-stone-500">
            Token tersedia: {ALLOWED_KTA_TOKENS.join(", ")}. Token {"{SEQ}"} wajib ada.
            Nomor urut berikutnya saat ini:{" "}
            <strong className="font-mono">{nextSeq}</strong>.
          </p>

          {canManage && (
            <div className="flex justify-end pt-2">
              <Button type="submit" isLoading={busy} disabled={!preview.valid}>
                Simpan Pengaturan Format KTA
              </Button>
            </div>
          )}
        </form>
      </section>
    </div>
  );
}

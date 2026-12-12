import type { DocumentExportFormat, ExportDocumentInput } from "@/lib/export-documents";
import { formatRupiah } from "@/lib/money";
import { writeAudit } from "@/modules/audit";
import { securityEventRepository } from "@/modules/auth";
import { journalReadRepository } from "../repositories/journal-read.repository";
import { ledgerReportsRepository } from "../repositories/ledger-reports.repository";
import { transactionRepository } from "../repositories/transaction.repository";
import type { FinanceActorContext } from "../types";

export type FinanceExportDataset = "trial_balance" | "journals" | "transactions";

export class FinanceExportService {
  async buildExportDataset(params: {
    dataset: FinanceExportDataset;
    format: DocumentExportFormat;
    asOfDate?: string | undefined;
    actor: FinanceActorContext;
  }): Promise<{ fileBaseName: string; document: ExportDocumentInput }> {
    const dateTag = new Date().toISOString().slice(0, 10);
    let document: ExportDocumentInput;
    let fileBaseName: string;

    if (params.dataset === "trial_balance") {
      const tb = await ledgerReportsRepository.getTrialBalance(params.asOfDate);
      fileBaseName = `neraca-saldo-ynbp-${params.asOfDate ?? dateTag}`;
      document = {
        title: "Neraca Saldo (Trial Balance)",
        subtitle: params.asOfDate
          ? `Per Tanggal ${params.asOfDate} (${tb.isBalanced ? "Seimbang" : "Tidak Seimbang"})`
          : `Semua Periode Terposting (${tb.isBalanced ? "Seimbang" : "Tidak Seimbang"})`,
        sheetName: "Neraca Saldo",
        headers: [
          "Kode",
          "Nama Akun",
          "Tipe",
          "Mutasi Debit",
          "Mutasi Kredit",
          "Saldo Debit",
          "Saldo Kredit",
        ],
        rows: [
          ...tb.rows.map((r) => [
            r.code,
            r.name,
            r.type,
            formatRupiah(r.debitTotal),
            formatRupiah(r.creditTotal),
            formatRupiah(r.closingDebit),
            formatRupiah(r.closingCredit),
          ]),
          [
            "TOTAL",
            tb.isBalanced ? "SEIMBANG" : "TIDAK SEIMBANG",
            "-",
            formatRupiah(tb.totalDebit),
            formatRupiah(tb.totalCredit),
            formatRupiah(tb.totalClosingDebit),
            formatRupiah(tb.totalClosingCredit),
          ],
        ],
      };
    } else if (params.dataset === "journals") {
      const { items } = await journalReadRepository.listEntries({ pageSize: 500 });
      fileBaseName = `jurnal-umum-ynbp-${dateTag}`;
      document = {
        title: "Daftar Jurnal Umum",
        subtitle: `Total ${items.length} entri jurnal`,
        sheetName: "Jurnal Umum",
        headers: [
          "No. Jurnal",
          "Tanggal",
          "Periode",
          "Sumber",
          "Keterangan",
          "Status",
          "Total Debit",
          "Total Kredit",
        ],
        rows: items.map((j) => [
          j.entryNo ?? "(Draf)",
          j.entryDate,
          `${j.fiscalYearCode}/P${String(j.periodNo).padStart(2, "0")}`,
          j.source,
          j.description,
          j.status,
          formatRupiah(j.totalDebit),
          formatRupiah(j.totalCredit),
        ]),
      };
    } else {
      const txns = await transactionRepository.listTransactions();
      fileBaseName = `transaksi-keuangan-ynbp-${dateTag}`;
      document = {
        title: "Daftar Transaksi Operasional",
        subtitle: `Total ${txns.length} transaksi`,
        sheetName: "Transaksi",
        headers: [
          "Tanggal",
          "Jenis",
          "Keterangan",
          "Rekening",
          "Kategori",
          "Pihak",
          "Nominal",
          "Status",
          "No. Jurnal",
        ],
        rows: txns.map((t) => [
          t.txnDate,
          t.type,
          t.description,
          t.cashBankAccountName,
          t.categoryName ?? "-",
          t.partyName ?? "-",
          formatRupiah(t.amount),
          t.status,
          t.journalEntryNo ?? "-",
        ]),
      };
    }

    await Promise.all([
      writeAudit({
        actorUserId: params.actor.actorUserId,
        action: "finance.export",
        entityType: "finance_reports",
        entityId: params.dataset,
        after: {
          dataset: params.dataset,
          format: params.format,
          rowCount: document.rows.length,
        },
        ip: params.actor.ip,
        userAgent: params.actor.userAgent,
        requestId: params.actor.requestId,
      }),
      securityEventRepository.record("DATA_EXPORTED", {
        userId: params.actor.actorUserId,
        ip: params.actor.ip,
        userAgent: params.actor.userAgent,
        details: {
          module: "finance",
          dataset: params.dataset,
          format: params.format,
          rowCount: document.rows.length,
        },
      }),
    ]);

    return { fileBaseName, document };
  }
}

export const financeExportService = new FinanceExportService();

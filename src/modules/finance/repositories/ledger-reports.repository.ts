import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import type { PrismaClient } from "@prisma/client";
import { formatIsoDateOnly, parseIsoDateOnly } from "../lib/date-utils";
import type { LedgerMutationRow, TrialBalanceReport, TrialBalanceRow } from "../types";

export class LedgerReportsRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async getGeneralLedger(params: {
    accountId: string;
    startDate?: string | undefined;
    endDate?: string | undefined;
  }): Promise<LedgerMutationRow[]> {
    const account = await this.client.chartOfAccount.findUnique({
      where: { id: params.accountId },
      select: { normalBalance: true },
    });
    if (!account) throw new NotFoundError("Akun COA tidak ditemukan.");

    const lines = await this.client.journalLine.findMany({
      where: {
        accountId: params.accountId,
        entry: {
          status: { in: ["POSTED", "VOID"] },
          ...(params.startDate || params.endDate
            ? {
                entryDate: {
                  ...(params.startDate
                    ? { gte: parseIsoDateOnly(params.startDate) }
                    : {}),
                  ...(params.endDate ? { lte: parseIsoDateOnly(params.endDate) } : {}),
                },
              }
            : {}),
        },
      },
      orderBy: [
        { entry: { entryDate: "asc" } },
        { entry: { postedAt: "asc" } },
        { lineNo: "asc" },
      ],
      include: {
        entry: {
          select: { id: true, entryNo: true, entryDate: true, description: true },
        },
      },
    });

    let running = BigInt(0);
    return lines.map((l) => {
      running =
        account.normalBalance === "DEBIT"
          ? running + l.debit - l.credit
          : running + l.credit - l.debit;
      return {
        lineId: l.id,
        entryId: l.entry.id,
        entryNo: l.entry.entryNo,
        entryDate: formatIsoDateOnly(l.entry.entryDate),
        description: l.entry.description,
        memo: l.memo,
        debit: l.debit.toString(),
        credit: l.credit.toString(),
        runningBalance: running.toString(),
        netAssetClass: l.netAssetClass,
      };
    });
  }

  async getTrialBalance(asOfDate?: string): Promise<TrialBalanceReport> {
    const accounts = await this.client.chartOfAccount.findMany({
      where: { isPostable: true },
      orderBy: [{ code: "asc" }],
      select: { id: true, code: true, name: true, type: true, normalBalance: true },
    });

    const lines = await this.client.journalLine.findMany({
      where: {
        entry: {
          status: { in: ["POSTED", "VOID"] },
          ...(asOfDate ? { entryDate: { lte: parseIsoDateOnly(asOfDate) } } : {}),
        },
      },
      select: { accountId: true, debit: true, credit: true },
    });

    const sums = new Map<string, { debit: bigint; credit: bigint }>();
    for (const l of lines) {
      const prev = sums.get(l.accountId) ?? { debit: BigInt(0), credit: BigInt(0) };
      sums.set(l.accountId, {
        debit: prev.debit + l.debit,
        credit: prev.credit + l.credit,
      });
    }

    let totalDebit = BigInt(0);
    let totalCredit = BigInt(0);
    let totalClosingDebit = BigInt(0);
    let totalClosingCredit = BigInt(0);

    const rows: TrialBalanceRow[] = accounts
      .map((acc) => {
        const s = sums.get(acc.id) ?? { debit: BigInt(0), credit: BigInt(0) };
        const net = s.debit - s.credit;
        const closingDebit = net > BigInt(0) ? net : BigInt(0);
        const closingCredit = net < BigInt(0) ? -net : BigInt(0);

        totalDebit += s.debit;
        totalCredit += s.credit;
        totalClosingDebit += closingDebit;
        totalClosingCredit += closingCredit;

        return {
          accountId: acc.id,
          code: acc.code,
          name: acc.name,
          type: acc.type,
          normalBalance: acc.normalBalance,
          debitTotal: s.debit.toString(),
          creditTotal: s.credit.toString(),
          closingDebit: closingDebit.toString(),
          closingCredit: closingCredit.toString(),
        };
      })
      .filter((r) => r.debitTotal !== "0" || r.creditTotal !== "0");

    return {
      rows,
      totalDebit: totalDebit.toString(),
      totalCredit: totalCredit.toString(),
      totalClosingDebit: totalClosingDebit.toString(),
      totalClosingCredit: totalClosingCredit.toString(),
      isBalanced: totalDebit === totalCredit && totalClosingDebit === totalClosingCredit,
    };
  }
}

export const ledgerReportsRepository = new LedgerReportsRepository();

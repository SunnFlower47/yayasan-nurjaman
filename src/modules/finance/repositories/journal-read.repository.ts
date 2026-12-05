import { db } from "@/lib/db";
import type { JournalStatus, PrismaClient } from "@prisma/client";
import { formatIsoDateOnly, formatTimestampIso } from "../lib/date-utils";
import type { JournalEntryDetail, JournalEntrySummary } from "../types";

function buildJournalWhere(filter?: {
  periodId?: string | undefined;
  status?: "ALL" | JournalStatus | undefined;
}) {
  return {
    ...(filter?.periodId && filter.periodId !== "ALL"
      ? { periodId: filter.periodId }
      : {}),
    ...(filter?.status && filter.status !== "ALL" ? { status: filter.status } : {}),
  };
}

function sumLinesBigInt(lines: Array<{ debit: bigint; credit: bigint }>) {
  let debitSum = BigInt(0);
  let creditSum = BigInt(0);
  for (const l of lines) {
    debitSum += l.debit;
    creditSum += l.credit;
  }
  return { debitSum, creditSum };
}

export class JournalReadRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async listEntries(filter?: {
    periodId?: string | undefined;
    status?: "ALL" | JournalStatus | undefined;
    page?: number | undefined;
    pageSize?: number | undefined;
  }): Promise<{ items: JournalEntrySummary[]; totalItems: number }> {
    const page = filter?.page ?? 1;
    const pageSize = filter?.pageSize ?? 20;
    const where = buildJournalWhere(filter);

    const [totalItems, rows] = await Promise.all([
      this.client.journalEntry.count({ where }),
      this.client.journalEntry.findMany({
        where,
        orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          period: { select: { periodNo: true, fiscalYear: { select: { code: true } } } },
          creator: { select: { name: true } },
          reversedBy: { select: { entryNo: true } },
          lines: { select: { debit: true, credit: true } },
        },
      }),
    ]);

    const items = rows.map((r): JournalEntrySummary => {
      const { debitSum, creditSum } = sumLinesBigInt(r.lines);
      return {
        id: r.id,
        entryNo: r.entryNo,
        entryDate: formatIsoDateOnly(r.entryDate),
        periodId: r.periodId,
        periodNo: r.period.periodNo,
        fiscalYearCode: r.period.fiscalYear.code,
        source: r.source,
        description: r.description,
        status: r.status,
        reversesEntryId: r.reversesEntryId,
        reversedByEntryNo: r.reversedBy?.entryNo ?? null,
        totalDebit: debitSum.toString(),
        totalCredit: creditSum.toString(),
        createdByName: r.creator.name,
        postedAt: formatTimestampIso(r.postedAt),
        version: r.version,
      };
    });

    return { items, totalItems };
  }

  async getEntryDetail(entryId: string): Promise<JournalEntryDetail | null> {
    const r = await this.client.journalEntry.findUnique({
      where: { id: entryId },
      include: {
        period: { select: { periodNo: true, fiscalYear: { select: { code: true } } } },
        creator: { select: { name: true } },
        reversedBy: { select: { entryNo: true } },
        lines: {
          orderBy: [{ lineNo: "asc" }],
          include: { account: { select: { code: true, name: true, type: true } } },
        },
      },
    });
    if (!r) return null;

    const { debitSum, creditSum } = sumLinesBigInt(r.lines);
    return {
      id: r.id,
      entryNo: r.entryNo,
      entryDate: formatIsoDateOnly(r.entryDate),
      periodId: r.periodId,
      periodNo: r.period.periodNo,
      fiscalYearCode: r.period.fiscalYear.code,
      source: r.source,
      description: r.description,
      status: r.status,
      reversesEntryId: r.reversesEntryId,
      reversedByEntryNo: r.reversedBy?.entryNo ?? null,
      totalDebit: debitSum.toString(),
      totalCredit: creditSum.toString(),
      createdByName: r.creator.name,
      postedAt: formatTimestampIso(r.postedAt),
      version: r.version,
      lines: r.lines.map((l) => ({
        id: l.id,
        lineNo: l.lineNo,
        accountId: l.accountId,
        accountCode: l.account.code,
        accountName: l.account.name,
        accountType: l.account.type,
        debit: l.debit.toString(),
        credit: l.credit.toString(),
        memo: l.memo,
        netAssetClass: l.netAssetClass,
        restrictedFundId: l.restrictedFundId,
        projectId: l.projectId,
        partyId: l.partyId,
      })),
    };
  }
}

export const journalReadRepository = new JournalReadRepository();

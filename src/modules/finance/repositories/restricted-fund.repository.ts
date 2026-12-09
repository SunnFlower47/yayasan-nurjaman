import { db } from "@/lib/db";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import type { Prisma, PrismaClient } from "@prisma/client";
import { formatIsoDateOnly, parseIsoDateOnly } from "../lib/date-utils";
import type {
  CreateReleaseInput,
  UpsertRestrictedFundInput,
} from "../schemas/funds-budgets-schemas";
import type { RestrictedFundItem, RestrictionReleaseItem } from "../types";
import { createPostedJournalWithLines } from "./journal.repository";
import { runRepeatableReadTx } from "./ledger-sequence";

interface FundAggregationRow {
  restricted_fund_id: string;
  revenue_net: bigint;
  expense_net: bigint;
  released_net: bigint;
  net_ledger: bigint;
}

function mapFundWithBalance(
  f: Prisma.RestrictedFundGetPayload<{
    include: { donorParty: { select: { name: true } } };
  }>,
  agg: FundAggregationRow | undefined
): RestrictedFundItem {
  const rev = agg ? agg.revenue_net : 0n;
  const exp = agg ? agg.expense_net : 0n;
  const rel = agg ? agg.released_net : 0n;
  const net = agg ? agg.net_ledger : 0n;
  return {
    id: f.id,
    code: f.code,
    name: f.name,
    purpose: f.purpose,
    donorPartyId: f.donorPartyId,
    donorPartyName: f.donorParty ? f.donorParty.name : null,
    restrictionType: f.restrictionType,
    expiresOn: formatIsoDateOnly(f.expiresOn) || null,
    targetAmount: f.targetAmount !== null ? f.targetAmount.toString() : null,
    status: f.status,
    notes: f.notes,
    totalRevenue: rev.toString(),
    totalExpense: exp.toString(),
    totalReleased: rel.toString(),
    unreleasedBalance: (rev - rel).toString(),
    netLedgerBalance: net.toString(),
  };
}

async function resolveReleaseAccountsTx(
  tx: Prisma.TransactionClient,
  dateObj: Date,
  outCode: string,
  inCode: string
) {
  const period = await tx.accountingPeriod.findFirst({
    where: { startDate: { lte: dateObj }, endDate: { gte: dateObj } },
    include: { fiscalYear: { select: { status: true } } },
  });
  if (!period || period.status !== "OPEN" || period.fiscalYear.status !== "OPEN") {
    throw new ValidationError("Periode akuntansi pada tanggal pelepasan sudah CLOSED.");
  }
  const [outAcc, inAcc] = await Promise.all([
    tx.chartOfAccount.findUnique({
      where: { code: outCode },
      select: { id: true, isPostable: true },
    }),
    tx.chartOfAccount.findUnique({
      where: { code: inCode },
      select: { id: true, isPostable: true },
    }),
  ]);
  if (!outAcc?.isPostable || !inAcc?.isPostable) {
    throw new ValidationError(
      `Akun reklasifikasi (${outCode} / ${inCode}) wajib aktif & postable.`
    );
  }
  return { periodId: period.id, outAccId: outAcc.id, inAccId: inAcc.id };
}

export class RestrictedFundRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async listFundsWithDynamicBalances(): Promise<RestrictedFundItem[]> {
    const [funds, aggRows] = await Promise.all([
      this.client.restrictedFund.findMany({
        include: { donorParty: { select: { name: true } } },
        orderBy: [{ status: "asc" }, { code: "asc" }],
      }),
      this.client.$queryRaw<FundAggregationRow[]>`
        SELECT
          jl.restricted_fund_id,
          COALESCE(SUM(CASE WHEN coa.type = 'REVENUE' THEN jl.credit - jl.debit ELSE 0 END), 0)::bigint AS revenue_net,
          COALESCE(SUM(CASE WHEN coa.type = 'EXPENSE' AND je.source <> 'RELEASE' THEN jl.debit - jl.credit ELSE 0 END), 0)::bigint AS expense_net,
          COALESCE(SUM(CASE WHEN je.source = 'RELEASE' THEN jl.debit - jl.credit ELSE 0 END), 0)::bigint AS released_net,
          COALESCE(SUM(CASE WHEN coa.type IN ('REVENUE', 'EXPENSE', 'NET_ASSET') THEN jl.credit - jl.debit ELSE 0 END), 0)::bigint AS net_ledger
        FROM journal_lines jl
        JOIN journal_entries je ON je.id = jl.entry_id
        JOIN chart_of_accounts coa ON coa.id = jl.account_id
        WHERE jl.restricted_fund_id IS NOT NULL
          AND je.status IN ('POSTED'::journal_status, 'VOID'::journal_status)
        GROUP BY jl.restricted_fund_id
      `,
    ]);
    const aggMap = new Map(aggRows.map((r) => [r.restricted_fund_id, r]));
    return funds.map((f) => mapFundWithBalance(f, aggMap.get(f.id)));
  }

  async upsertFund(input: UpsertRestrictedFundInput): Promise<{ id: string }> {
    const dup = await this.client.restrictedFund.findFirst({
      where: { code: input.code, ...(input.id ? { id: { not: input.id } } : {}) },
      select: { id: true },
    });
    if (dup) throw new ConflictError(`Kode dana terikat '${input.code}' sudah dipakai.`);

    const data = {
      code: input.code,
      name: input.name,
      purpose: input.purpose,
      donorPartyId: input.donorPartyId ?? null,
      restrictionType: input.restrictionType,
      expiresOn: input.expiresOn ? parseIsoDateOnly(input.expiresOn) : null,
      targetAmount: input.targetAmount ?? null,
      status: input.status,
      notes: input.notes ?? null,
    };
    const row = input.id
      ? await this.client.restrictedFund.update({
          where: { id: input.id },
          data,
          select: { id: true },
        })
      : await this.client.restrictedFund.create({ data, select: { id: true } });
    return { id: row.id };
  }

  async listReleases(): Promise<RestrictionReleaseItem[]> {
    const rows = await this.client.restrictionRelease.findMany({
      include: {
        restrictedFund: { select: { code: true, name: true } },
        journalEntry: { select: { id: true, entryNo: true } },
        creator: { select: { name: true } },
      },
      orderBy: [{ releaseDate: "desc" }, { createdAt: "desc" }],
      take: 100,
    });
    return rows.map((r) => ({
      id: r.id,
      restrictedFundId: r.restrictedFundId,
      fundCode: r.restrictedFund.code,
      fundName: r.restrictedFund.name,
      releaseDate: formatIsoDateOnly(r.releaseDate),
      amount: r.amount.toString(),
      reason: r.reason,
      journalEntryId: r.journalEntryId,
      journalEntryNo: r.journalEntry.entryNo,
      transactionId: r.transactionId,
      notes: r.notes,
      createdByName: r.creator.name,
    }));
  }

  async createRelease(
    input: CreateReleaseInput,
    actorUserId: string
  ): Promise<{ id: string; journalEntryId: string; journalEntryNo: string }> {
    const dateObj = parseIsoDateOnly(input.releaseDate);
    return runRepeatableReadTx(this.client, async (tx) => {
      const fund = await tx.restrictedFund.findUnique({
        where: { id: input.restrictedFundId },
        select: { id: true, code: true, name: true, status: true },
      });
      if (!fund) throw new NotFoundError("Dana terikat tidak ditemukan.");
      if (fund.status !== "ACTIVE") {
        throw new ConflictError(`Dana terikat berstatus ${fund.status}.`);
      }

      const { periodId, outAccId, inAccId } = await resolveReleaseAccountsTx(
        tx,
        dateObj,
        input.releaseOutAccountCode,
        input.releaseInAccountCode
      );
      const suffix = input.notes ? ` — ${input.notes}` : "";
      const desc = `[Pelepasan ${fund.code}] ${input.reason}${suffix}`;
      const je = await createPostedJournalWithLines(tx, {
        entryDate: dateObj,
        periodId,
        source: "RELEASE",
        description: desc,
        actorUserId,
        lines: [
          {
            accountId: outAccId,
            debit: input.amount,
            credit: 0n,
            memo: desc,
            netAssetClass: "WITH_RESTRICTION",
            restrictedFundId: fund.id,
          },
          {
            accountId: inAccId,
            debit: 0n,
            credit: input.amount,
            memo: desc,
            netAssetClass: "WITHOUT_RESTRICTION",
          },
        ],
      });

      const rel = await tx.restrictionRelease.create({
        data: {
          restrictedFundId: fund.id,
          releaseDate: dateObj,
          amount: input.amount,
          reason: input.reason,
          journalEntryId: je.id,
          transactionId: input.transactionId ?? null,
          notes: input.notes ?? null,
          createdBy: actorUserId,
        },
        select: { id: true },
      });
      return { id: rel.id, journalEntryId: je.id, journalEntryNo: je.entryNo };
    });
  }
}

export const restrictedFundRepository = new RestrictedFundRepository();

import { db } from "@/lib/db";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import type { PrismaClient } from "@prisma/client";
import { formatTimestampIso } from "../lib/date-utils";
import type {
  CreateBudgetVersionInput,
  UpsertBudgetLineInput,
} from "../schemas/funds-budgets-schemas";
import type { BudgetLineComparisonItem, BudgetVersionItem } from "../types";
import { runRepeatableReadTx } from "./ledger-sequence";

interface ActualAggRow {
  account_id: string;
  period_no: number;
  actual_net: bigint;
}

export class BudgetRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async listBudgetVersions(): Promise<BudgetVersionItem[]> {
    const [versions, actualRows] = await Promise.all([
      this.client.budgetVersion.findMany({
        include: {
          fiscalYear: { select: { code: true } },
          approver: { select: { name: true } },
          lines: {
            include: { account: { select: { code: true, name: true, type: true } } },
            orderBy: [{ account: { code: "asc" } }, { periodNo: "asc" }],
          },
        },
        orderBy: [{ fiscalYear: { code: "desc" } }, { versionNo: "desc" }],
      }),
      this.client.$queryRaw<ActualAggRow[]>`
        SELECT
          jl.account_id,
          ap.period_no::int AS period_no,
          COALESCE(SUM(CASE WHEN coa.type = 'REVENUE' THEN jl.credit - jl.debit ELSE jl.debit - jl.credit END), 0)::bigint AS actual_net
        FROM journal_lines jl
        JOIN journal_entries je ON je.id = jl.entry_id
        JOIN accounting_periods ap ON ap.id = je.period_id
        JOIN chart_of_accounts coa ON coa.id = jl.account_id
        WHERE je.status IN ('POSTED'::journal_status, 'VOID'::journal_status)
          AND coa.type IN ('REVENUE', 'EXPENSE')
        GROUP BY jl.account_id, ap.period_no
      `,
    ]);

    return versions.map((v) => {
      const lines: BudgetLineComparisonItem[] = v.lines.map((ln) => {
        const matched = actualRows.filter(
          (a) =>
            a.account_id === ln.accountId &&
            (ln.periodNo === null || a.period_no === ln.periodNo)
        );
        const actual = matched.reduce((acc, r) => acc + r.actual_net, 0n);
        const remaining = ln.amount - actual;
        return {
          id: ln.id,
          accountId: ln.accountId,
          accountCode: ln.account.code,
          accountName: ln.account.name,
          accountType: ln.account.type,
          periodNo: ln.periodNo,
          budgetAmount: ln.amount.toString(),
          actualAmount: actual.toString(),
          remainingAmount: remaining.toString(),
          notes: ln.notes,
        };
      });
      const totalBudget = v.lines.reduce((acc, l) => acc + l.amount, 0n);
      return {
        id: v.id,
        fiscalYearId: v.fiscalYearId,
        fiscalYearCode: v.fiscalYear.code,
        scope: v.scope,
        versionNo: v.versionNo,
        name: v.name,
        status: v.status,
        approvedByName: v.approver?.name ?? null,
        approvedAt: v.approvedAt ? formatTimestampIso(v.approvedAt) : null,
        notes: v.notes,
        totalBudget: totalBudget.toString(),
        lines,
      };
    });
  }

  async createVersion(
    input: CreateBudgetVersionInput
  ): Promise<{ id: string; versionNo: number }> {
    return runRepeatableReadTx(this.client, async (tx) => {
      const agg = await tx.budgetVersion.aggregate({
        where: { fiscalYearId: input.fiscalYearId, projectId: null },
        _max: { versionNo: true },
      });
      const nextVer = (agg._max.versionNo ?? 0) + 1;
      const created = await tx.budgetVersion.create({
        data: {
          fiscalYearId: input.fiscalYearId,
          scope: "ORGANIZATION",
          projectId: null,
          versionNo: nextVer,
          name: input.name,
          status: "DRAFT",
          notes: input.notes ?? null,
        },
        select: { id: true, versionNo: true },
      });

      if (input.copyFromVersionId) {
        const srcLines = await tx.budgetLine.findMany({
          where: { budgetVersionId: input.copyFromVersionId },
        });
        if (srcLines.length > 0) {
          await tx.budgetLine.createMany({
            data: srcLines.map((l) => ({
              budgetVersionId: created.id,
              accountId: l.accountId,
              periodNo: l.periodNo,
              amount: l.amount,
              notes: l.notes,
            })),
          });
        }
      }
      return created;
    });
  }

  private async assertLineEditable(
    budgetVersionId: string,
    accountId: string
  ): Promise<void> {
    const [bv, acc] = await Promise.all([
      this.client.budgetVersion.findUnique({
        where: { id: budgetVersionId },
        select: { status: true },
      }),
      this.client.chartOfAccount.findUnique({
        where: { id: accountId },
        select: { isPostable: true, isActive: true },
      }),
    ]);
    if (!bv) throw new NotFoundError("Versi anggaran tidak ditemukan.");
    if (bv.status !== "DRAFT") {
      throw new ConflictError("Hanya versi anggaran DRAFT yang boleh diubah.");
    }
    if (!acc?.isPostable || !acc.isActive) {
      throw new ValidationError("Akun anggaran wajib aktif dan postable.");
    }
  }

  async upsertLine(input: UpsertBudgetLineInput): Promise<void> {
    await this.assertLineEditable(input.budgetVersionId, input.accountId);
    const periodVal = input.periodNo ?? null;
    const existing = await this.client.budgetLine.findFirst({
      where: {
        budgetVersionId: input.budgetVersionId,
        accountId: input.accountId,
        periodNo: periodVal,
      },
      select: { id: true },
    });
    if (existing) {
      await this.client.budgetLine.update({
        where: { id: existing.id },
        data: { amount: input.amount, notes: input.notes ?? null },
      });
      return;
    }
    await this.client.budgetLine.create({
      data: {
        budgetVersionId: input.budgetVersionId,
        accountId: input.accountId,
        periodNo: periodVal,
        amount: input.amount,
        notes: input.notes ?? null,
      },
    });
  }

  async approveVersion(budgetVersionId: string, actorUserId: string): Promise<void> {
    await runRepeatableReadTx(this.client, async (tx) => {
      const target = await tx.budgetVersion.findUnique({
        where: { id: budgetVersionId },
        select: {
          id: true,
          fiscalYearId: true,
          scope: true,
          projectId: true,
          status: true,
        },
      });
      if (!target) throw new NotFoundError("Versi anggaran tidak ditemukan.");
      if (target.status !== "DRAFT") {
        throw new ConflictError(
          `Versi anggaran berstatus ${target.status} tidak dapat disetujui.`
        );
      }

      await tx.budgetVersion.updateMany({
        where: {
          fiscalYearId: target.fiscalYearId,
          scope: target.scope,
          projectId: target.projectId,
          status: "APPROVED",
        },
        data: { status: "SUPERSEDED" },
      });

      await tx.budgetVersion.update({
        where: { id: target.id },
        data: { status: "APPROVED", approvedBy: actorUserId, approvedAt: new Date() },
      });
    });
  }
}

export const budgetRepository = new BudgetRepository();

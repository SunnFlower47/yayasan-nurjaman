import { writeAudit } from "@/modules/audit";
import { budgetRepository, BudgetRepository } from "../repositories/budget.repository";
import {
  approveBudgetSchema,
  createBudgetVersionSchema,
  upsertBudgetLineSchema,
} from "../schemas/funds-budgets-schemas";
import type { BudgetVersionItem, FinanceActorContext } from "../types";

export class BudgetService {
  constructor(private readonly repo: BudgetRepository = budgetRepository) {}

  listBudgetVersions(): Promise<BudgetVersionItem[]> {
    return this.repo.listBudgetVersions();
  }

  async createVersion(
    raw: unknown,
    actor: FinanceActorContext
  ): Promise<{ id: string; versionNo: number }> {
    const parsed = createBudgetVersionSchema.parse(raw);
    const created = await this.repo.createVersion(parsed);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "finance.budget.create_version",
      entityType: "budget_versions",
      entityId: created.id,
      after: { name: parsed.name, versionNo: created.versionNo },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return created;
  }

  async upsertLine(raw: unknown, actor: FinanceActorContext): Promise<void> {
    const parsed = upsertBudgetLineSchema.parse(raw);
    await this.repo.upsertLine(parsed);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "finance.budget.upsert_line",
      entityType: "budget_versions",
      entityId: parsed.budgetVersionId,
      after: {
        accountId: parsed.accountId,
        periodNo: parsed.periodNo ?? null,
        amount: parsed.amount.toString(),
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
  }

  async approveVersion(raw: unknown, actor: FinanceActorContext): Promise<void> {
    const parsed = approveBudgetSchema.parse(raw);
    await this.repo.approveVersion(parsed.budgetVersionId, actor.actorUserId);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "finance.budget.approve",
      entityType: "budget_versions",
      entityId: parsed.budgetVersionId,
      after: { status: "APPROVED" },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
  }
}

export const budgetService = new BudgetService();

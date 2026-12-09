import { writeAudit } from "@/modules/audit";
import {
  restrictedFundRepository,
  RestrictedFundRepository,
} from "../repositories/restricted-fund.repository";
import {
  createReleaseSchema,
  upsertRestrictedFundSchema,
} from "../schemas/funds-budgets-schemas";
import type {
  FinanceActorContext,
  RestrictedFundItem,
  RestrictionReleaseItem,
} from "../types";

export class RestrictedFundService {
  constructor(
    private readonly repo: RestrictedFundRepository = restrictedFundRepository
  ) {}

  listFunds(): Promise<RestrictedFundItem[]> {
    return this.repo.listFundsWithDynamicBalances();
  }

  listReleases(): Promise<RestrictionReleaseItem[]> {
    return this.repo.listReleases();
  }

  async upsertFund(raw: unknown, actor: FinanceActorContext): Promise<{ id: string }> {
    const parsed = upsertRestrictedFundSchema.parse(raw);
    const saved = await this.repo.upsertFund(parsed);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: parsed.id
        ? "finance.restricted_fund.update"
        : "finance.restricted_fund.create",
      entityType: "restricted_funds",
      entityId: saved.id,
      after: { code: parsed.code, name: parsed.name, status: parsed.status },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return saved;
  }

  async createRelease(
    raw: unknown,
    actor: FinanceActorContext
  ): Promise<{ id: string; journalEntryId: string; journalEntryNo: string }> {
    const parsed = createReleaseSchema.parse(raw);
    const res = await this.repo.createRelease(parsed, actor.actorUserId);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "finance.restricted_fund.release",
      entityType: "restriction_releases",
      entityId: res.id,
      after: {
        restrictedFundId: parsed.restrictedFundId,
        amount: parsed.amount.toString(),
        reason: parsed.reason,
        journalEntryNo: res.journalEntryNo,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return res;
  }
}

export const restrictedFundService = new RestrictedFundService();

import { writeAudit } from "@/modules/audit";
import {
  partyCategoryRepository,
  PartyCategoryRepository,
} from "../repositories/party-category.repository";
import { upsertCategorySchema, upsertPartySchema } from "../schemas/transaction-schemas";
import type { FinanceActorContext, PartyItem, TransactionCategoryItem } from "../types";

export class PartyCategoryService {
  constructor(private readonly repo: PartyCategoryRepository = partyCategoryRepository) {}

  listParties(): Promise<PartyItem[]> {
    return this.repo.listParties();
  }

  async upsertParty(raw: unknown, actor: FinanceActorContext): Promise<PartyItem> {
    const parsed = upsertPartySchema.parse(raw);
    const saved = await this.repo.upsertParty(parsed);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: parsed.id ? "finance.party.update" : "finance.party.create",
      entityType: "parties",
      entityId: saved.id,
      after: {
        name: saved.name,
        isDonor: saved.isDonor,
        isVendor: saved.isVendor,
        isBeneficiary: saved.isBeneficiary,
        taxIdMask: saved.taxIdMask,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return saved;
  }

  async deleteParty(id: string, actor: FinanceActorContext): Promise<void> {
    await this.repo.softDeleteParty(id);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "finance.party.delete",
      entityType: "parties",
      entityId: id,
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
  }

  listCategories(onlyActive = false): Promise<TransactionCategoryItem[]> {
    return this.repo.listCategories(onlyActive);
  }

  async upsertCategory(
    raw: unknown,
    actor: FinanceActorContext
  ): Promise<TransactionCategoryItem> {
    const parsed = upsertCategorySchema.parse(raw);
    const saved = await this.repo.upsertCategory(parsed);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: parsed.id ? "finance.category.update" : "finance.category.create",
      entityType: "transaction_categories",
      entityId: saved.id,
      after: {
        type: saved.type,
        name: saved.name,
        accountCode: saved.accountCode,
        isActive: saved.isActive,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return saved;
  }
}

export const partyCategoryService = new PartyCategoryService();

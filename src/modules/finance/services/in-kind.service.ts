import { writeAudit } from "@/modules/audit";
import { inKindRepository, InKindRepository } from "../repositories/in-kind.repository";
import { createInKindDonationSchema } from "../schemas/funds-budgets-schemas";
import type { FinanceActorContext, InKindDonationItem } from "../types";

export class InKindService {
  constructor(private readonly repo: InKindRepository = inKindRepository) {}

  listDonations(): Promise<InKindDonationItem[]> {
    return this.repo.listDonations();
  }

  async createDonation(
    raw: unknown,
    actor: FinanceActorContext
  ): Promise<{
    id: string;
    journalEntryId: string | null;
    journalEntryNo: string | null;
  }> {
    const parsed = createInKindDonationSchema.parse(raw);
    const saved = await this.repo.createDonation(parsed, actor.actorUserId);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "finance.in_kind.create",
      entityType: "in_kind_donations",
      entityId: saved.id,
      after: {
        donationDate: parsed.donationDate,
        estimatedValue: parsed.estimatedValue.toString(),
        isRecognized: parsed.isRecognized,
        journalEntryNo: saved.journalEntryNo,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return saved;
  }
}

export const inKindService = new InKindService();

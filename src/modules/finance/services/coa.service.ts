import { writeAudit } from "@/modules/audit";
import { coaRepository } from "../repositories/coa.repository";
import type { UpsertCashBankInput, UpsertCoaInput } from "../schemas/ledger-schemas";
import type {
  CashBankAccountItem,
  ChartOfAccountItem,
  CoaValidationStatus,
  FinanceActorContext,
} from "../types";

export class CoaService {
  async getCoaValidationStatus(): Promise<CoaValidationStatus> {
    return coaRepository.getCoaValidationStatus();
  }

  async markCoaValidated(
    validated: boolean,
    actor: FinanceActorContext
  ): Promise<CoaValidationStatus> {
    const before = await coaRepository.getCoaValidationStatus();
    const after = await coaRepository.setCoaValidated({
      validated,
      actorUserId: actor.actorUserId,
      actorUsername: actor.actorUsername,
    });

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: validated ? "coa.validate" : "coa.unvalidate",
      entityType: "app_settings",
      entityId: "coa_validated",
      before: { ...before },
      after: { ...after },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return after;
  }

  async listAccounts(): Promise<ChartOfAccountItem[]> {
    return coaRepository.listAccounts();
  }

  async upsertAccount(
    input: UpsertCoaInput,
    actor: FinanceActorContext
  ): Promise<{ id: string }> {
    const saved = await coaRepository.upsertAccount(input);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: input.id ? "coa.update" : "coa.create",
      entityType: "chart_of_accounts",
      entityId: saved.id,
      after: {
        code: input.code,
        name: input.name,
        type: input.type,
        isPostable: input.isPostable,
        isCashBank: input.isCashBank,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return saved;
  }

  async listCashBankAccounts(): Promise<CashBankAccountItem[]> {
    return coaRepository.listCashBankAccounts();
  }

  async upsertCashBankAccount(
    input: UpsertCashBankInput,
    actor: FinanceActorContext
  ): Promise<{ id: string }> {
    const saved = await coaRepository.upsertCashBankAccount(input);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: input.id ? "cash_bank.update" : "cash_bank.create",
      entityType: "cash_bank_accounts",
      entityId: saved.id,
      after: {
        accountId: input.accountId,
        name: input.name,
        kind: input.kind,
        bankName: input.bankName ?? null,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return saved;
  }
}

export const coaService = new CoaService();

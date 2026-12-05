import { writeAudit } from "@/modules/audit";
import { periodRepository } from "../repositories/period.repository";
import type { FinanceActorContext, FiscalYearItem, PeriodLogItem } from "../types";

export class PeriodService {
  async listFiscalYears(): Promise<FiscalYearItem[]> {
    return periodRepository.listFiscalYears();
  }

  async listPeriodLogs(): Promise<PeriodLogItem[]> {
    return periodRepository.listPeriodLogs();
  }

  async createFiscalYear(
    year: number,
    actor: FinanceActorContext
  ): Promise<{ id: string; code: string }> {
    const created = await periodRepository.createFiscalYear(year);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "fiscal_year.create",
      entityType: "fiscal_years",
      entityId: created.id,
      after: { code: created.code, periodsCount: 12 },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return created;
  }

  async closePeriod(periodId: string, actor: FinanceActorContext): Promise<void> {
    await periodRepository.closePeriod({ periodId, actorUserId: actor.actorUserId });
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "period.close",
      entityType: "accounting_periods",
      entityId: periodId,
      after: { status: "CLOSED" },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
  }

  async reopenPeriod(
    periodId: string,
    reason: string,
    actor: FinanceActorContext
  ): Promise<void> {
    await periodRepository.reopenPeriod({
      periodId,
      reason,
      actorUserId: actor.actorUserId,
    });
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "period.reopen",
      entityType: "accounting_periods",
      entityId: periodId,
      after: { status: "OPEN", reason },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
  }
}

export const periodService = new PeriodService();

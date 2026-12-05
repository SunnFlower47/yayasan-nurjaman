import { db } from "@/lib/db";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import type { PrismaClient } from "@prisma/client";
import { formatIsoDateOnly, formatTimestampIso } from "../lib/date-utils";
import type { AccountingPeriodItem, FiscalYearItem, PeriodLogItem } from "../types";

export class PeriodRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async listFiscalYears(): Promise<FiscalYearItem[]> {
    const rows = await this.client.fiscalYear.findMany({
      orderBy: [{ code: "desc" }],
      include: {
        periods: {
          orderBy: [{ periodNo: "asc" }],
        },
      },
    });

    return rows.map((fy) => ({
      id: fy.id,
      code: fy.code,
      startDate: formatIsoDateOnly(fy.startDate),
      endDate: formatIsoDateOnly(fy.endDate),
      status: fy.status,
      periods: fy.periods.map((p): AccountingPeriodItem => ({
        id: p.id,
        fiscalYearId: p.fiscalYearId,
        fiscalYearCode: fy.code,
        periodNo: p.periodNo,
        startDate: formatIsoDateOnly(p.startDate),
        endDate: formatIsoDateOnly(p.endDate),
        status: p.status,
        closedAt: formatTimestampIso(p.closedAt),
      })),
    }));
  }

  async listPeriodLogs(): Promise<PeriodLogItem[]> {
    const logs = await this.client.periodStatusLog.findMany({
      orderBy: [{ performedAt: "desc" }],
      take: 100,
      include: {
        period: {
          select: {
            periodNo: true,
            fiscalYear: { select: { code: true } },
          },
        },
        performer: { select: { name: true } },
      },
    });

    return logs.map((l) => ({
      id: l.id,
      periodId: l.periodId,
      periodNo: l.period.periodNo,
      fiscalYearCode: l.period.fiscalYear.code,
      action: l.action,
      reason: l.reason,
      performedByName: l.performer.name,
      performedAt: l.performedAt.toISOString(),
    }));
  }

  async createFiscalYear(year: number): Promise<{ id: string; code: string }> {
    const code = String(year);
    const dup = await this.client.fiscalYear.findUnique({
      where: { code },
      select: { id: true },
    });
    if (dup) {
      throw new ConflictError(`Tahun buku ${code} sudah terdaftar.`);
    }

    try {
      return await this.client.$transaction(async (tx) => {
        const fy = await tx.fiscalYear.create({
          data: {
            code,
            startDate: new Date(Date.UTC(year, 0, 1)),
            endDate: new Date(Date.UTC(year, 11, 31)),
            status: "OPEN",
          },
          select: { id: true, code: true },
        });
        const periods = Array.from({ length: 12 }, (_, idx) => ({
          fiscalYearId: fy.id,
          periodNo: idx + 1,
          startDate: new Date(Date.UTC(year, idx, 1)),
          endDate: new Date(Date.UTC(year, idx + 1, 0)),
          status: "OPEN" as const,
        }));
        await tx.accountingPeriod.createMany({ data: periods });
        return fy;
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("23P01") || msg.includes("no_overlap")) {
        throw new ConflictError(
          "Rentang tahun buku tumpang tindih dengan tahun buku lain."
        );
      }
      throw err;
    }
  }

  async closePeriod(params: { periodId: string; actorUserId: string }): Promise<void> {
    await this.client.$transaction(async (tx) => {
      const period = await tx.accountingPeriod.findUnique({
        where: { id: params.periodId },
        include: { fiscalYear: { select: { status: true } } },
      });
      if (!period) throw new NotFoundError("Periode akuntansi tidak ditemukan.");
      if (period.status === "CLOSED") {
        throw new ConflictError("Periode tersebut sudah berstatus CLOSED.");
      }

      const now = new Date();
      await tx.accountingPeriod.update({
        where: { id: params.periodId },
        data: { status: "CLOSED", closedAt: now, closedBy: params.actorUserId },
      });
      await tx.periodStatusLog.create({
        data: {
          periodId: params.periodId,
          action: "CLOSE",
          reason: null,
          performedBy: params.actorUserId,
        },
      });
    });
  }

  async reopenPeriod(params: {
    periodId: string;
    reason: string;
    actorUserId: string;
  }): Promise<void> {
    await this.client.$transaction(async (tx) => {
      const period = await tx.accountingPeriod.findUnique({
        where: { id: params.periodId },
        include: { fiscalYear: { select: { status: true } } },
      });
      if (!period) throw new NotFoundError("Periode akuntansi tidak ditemukan.");
      if (period.status === "OPEN") {
        throw new ConflictError("Periode tersebut sudah berstatus OPEN.");
      }
      if (period.fiscalYear.status === "CLOSED") {
        throw new ValidationError(
          "Tahun buku sudah ditutup permanen sehingga periode tidak dapat dibuka kembali."
        );
      }

      await tx.accountingPeriod.update({
        where: { id: params.periodId },
        data: { status: "OPEN", closedAt: null, closedBy: null },
      });
      await tx.periodStatusLog.create({
        data: {
          periodId: params.periodId,
          action: "REOPEN",
          reason: params.reason.trim(),
          performedBy: params.actorUserId,
        },
      });
    });
  }
}

export const periodRepository = new PeriodRepository();

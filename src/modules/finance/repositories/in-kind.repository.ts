import { db } from "@/lib/db";
import { ValidationError } from "@/lib/errors";
import type { Prisma, PrismaClient } from "@prisma/client";
import { formatIsoDateOnly, parseIsoDateOnly } from "../lib/date-utils";
import type { CreateInKindInput } from "../schemas/funds-budgets-schemas";
import type { InKindDonationItem } from "../types";
import { createPostedJournalWithLines } from "./journal.repository";
import { runRepeatableReadTx } from "./ledger-sequence";

async function assertPostableTypedAccount(
  tx: Prisma.TransactionClient,
  accountId: string | null | undefined,
  expectedType: "ASSET" | "REVENUE"
): Promise<string> {
  const acc = accountId
    ? await tx.chartOfAccount.findUnique({
        where: { id: accountId },
        select: { id: true, type: true, isPostable: true },
      })
    : null;
  if (!acc || !acc.isPostable || acc.type !== expectedType) {
    throw new ValidationError(
      `Akun donasi non-kas wajib bertipe ${expectedType} postable.`
    );
  }
  return acc.id;
}

async function createInKindJournalTx(
  tx: Prisma.TransactionClient,
  input: CreateInKindInput,
  dateObj: Date,
  actorUserId: string
): Promise<{ id: string; entryNo: string }> {
  const period = await tx.accountingPeriod.findFirst({
    where: { startDate: { lte: dateObj }, endDate: { gte: dateObj } },
    include: { fiscalYear: { select: { status: true } } },
  });
  if (!period || period.status !== "OPEN" || period.fiscalYear.status !== "OPEN") {
    throw new ValidationError("Periode akuntansi pada tanggal donasi sudah CLOSED.");
  }
  const [assetAccId, revAccId] = await Promise.all([
    assertPostableTypedAccount(tx, input.assetAccountId, "ASSET"),
    assertPostableTypedAccount(tx, input.revenueAccountId, "REVENUE"),
  ]);
  const fundId = opt(input.restrictedFundId);
  const partyId = opt(input.donorPartyId);
  return createPostedJournalWithLines(tx, {
    entryDate: dateObj,
    periodId: period.id,
    source: "MANUAL",
    description: `[Donasi Non-Kas] ${input.description}`,
    actorUserId,
    lines: [
      {
        accountId: assetAccId,
        debit: input.estimatedValue,
        credit: 0n,
        memo: input.description,
        restrictedFundId: fundId,
        partyId,
      },
      {
        accountId: revAccId,
        debit: 0n,
        credit: input.estimatedValue,
        memo: input.description,
        netAssetClass: input.netAssetClass,
        restrictedFundId: fundId,
        partyId,
      },
    ],
  });
}

function opt<T>(val: T | null | undefined): T | null {
  return val ?? null;
}

export class InKindRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async listDonations(): Promise<InKindDonationItem[]> {
    const rows = await this.client.inKindDonation.findMany({
      include: {
        donorParty: { select: { name: true } },
        restrictedFund: { select: { name: true } },
        journalEntry: { select: { id: true, entryNo: true } },
        creator: { select: { name: true } },
      },
      orderBy: [{ donationDate: "desc" }, { createdAt: "desc" }],
      take: 100,
    });
    return rows.map((d) => ({
      id: d.id,
      donationDate: formatIsoDateOnly(d.donationDate),
      donorPartyId: d.donorPartyId,
      donorPartyName: opt(d.donorParty?.name),
      description: d.description,
      quantity: d.quantity ? d.quantity.toString() : null,
      unit: d.unit,
      estimatedValue: d.estimatedValue.toString(),
      valuationBasis: d.valuationBasis,
      netAssetClass: d.netAssetClass,
      restrictedFundId: d.restrictedFundId,
      restrictedFundName: opt(d.restrictedFund?.name),
      isRecognized: d.isRecognized,
      journalEntryId: d.journalEntryId,
      journalEntryNo: opt(d.journalEntry?.entryNo),
      createdByName: d.creator.name,
    }));
  }

  async createDonation(
    input: CreateInKindInput,
    actorUserId: string
  ): Promise<{
    id: string;
    journalEntryId: string | null;
    journalEntryNo: string | null;
  }> {
    const dateObj = parseIsoDateOnly(input.donationDate);
    return runRepeatableReadTx(this.client, async (tx) => {
      const je = input.isRecognized
        ? await createInKindJournalTx(tx, input, dateObj, actorUserId)
        : null;
      const created = await tx.inKindDonation.create({
        data: {
          donationDate: dateObj,
          donorPartyId: opt(input.donorPartyId),
          description: input.description,
          quantity: opt(input.quantity) || null,
          unit: opt(input.unit),
          estimatedValue: input.estimatedValue,
          valuationBasis: opt(input.valuationBasis),
          netAssetClass: input.netAssetClass,
          restrictedFundId: opt(input.restrictedFundId),
          isRecognized: input.isRecognized,
          journalEntryId: opt(je?.id),
          createdBy: actorUserId,
        },
        select: { id: true },
      });
      return {
        id: created.id,
        journalEntryId: opt(je?.id),
        journalEntryNo: opt(je?.entryNo),
      };
    });
  }
}

export const inKindRepository = new InKindRepository();

import { db } from "@/lib/db";
import type { PrismaClient } from "@prisma/client";
import {
  DEFAULT_KTA_NUMBER_FORMAT,
  KTA_NUMBER_FORMAT_KEY,
  parseKtaFormatJson,
  type KtaFormatWithSequence,
  type KtaNumberFormatConfig,
} from "../schemas/kta-format.schema";

export class SettingsRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async getKtaFormatSetting(
    referenceYear: number = new Date().getUTCFullYear()
  ): Promise<KtaFormatWithSequence> {
    const row = await this.client.appSetting.findUnique({
      where: { key: KTA_NUMBER_FORMAT_KEY },
      select: { value: true, updatedAt: true },
    });
    const config = row ? parseKtaFormatJson(row.value) : { ...DEFAULT_KTA_NUMBER_FORMAT };
    const seqYear = config.resetYearly ? referenceYear : null;

    const seq = await this.client.numberSequence.findFirst({
      where: { scope: "KTA", year: seqYear },
      select: { nextValue: true },
    });

    return {
      config,
      currentNextValue: seq ? Number(seq.nextValue) : 1,
      sequenceYear: seqYear,
      updatedAt: row?.updatedAt ? row.updatedAt.toISOString() : null,
    };
  }

  async upsertKtaFormatSetting(params: {
    config: KtaNumberFormatConfig;
    actorUserId: string;
  }): Promise<KtaFormatWithSequence> {
    const saved = await this.client.appSetting.upsert({
      where: { key: KTA_NUMBER_FORMAT_KEY },
      update: {
        value: { ...params.config },
        updatedBy: params.actorUserId,
      },
      create: {
        key: KTA_NUMBER_FORMAT_KEY,
        value: { ...params.config },
        description: "Format penomoran KTA otomatis saat nomor KTA dikosongkan",
        updatedBy: params.actorUserId,
      },
      select: { updatedAt: true },
    });

    const seqYear = params.config.resetYearly ? new Date().getUTCFullYear() : null;
    const seq = await this.client.numberSequence.findFirst({
      where: { scope: "KTA", year: seqYear },
      select: { nextValue: true },
    });

    return {
      config: params.config,
      currentNextValue: seq ? Number(seq.nextValue) : 1,
      sequenceYear: seqYear,
      updatedAt: saved.updatedAt.toISOString(),
    };
  }
}

export const settingsRepository = new SettingsRepository();

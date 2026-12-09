import { writeAudit } from "@/modules/audit";
import { settingsRepository } from "../repositories/settings.repository";
import type {
  KtaFormatWithSequence,
  KtaNumberFormatConfig,
} from "../schemas/kta-format.schema";

export interface SettingsActorContext {
  actorUserId: string;
  actorUsername: string;
  ip?: string | undefined;
  userAgent?: string | undefined;
  requestId?: string | undefined;
}

export class SettingsService {
  async getKtaFormatSetting(): Promise<KtaFormatWithSequence> {
    return settingsRepository.getKtaFormatSetting();
  }

  async updateKtaFormatSetting(
    config: KtaNumberFormatConfig,
    actor: SettingsActorContext
  ): Promise<KtaFormatWithSequence> {
    const beforeState = await settingsRepository.getKtaFormatSetting();
    const afterState = await settingsRepository.upsertKtaFormatSetting({
      config,
      actorUserId: actor.actorUserId,
    });

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "settings.kta_format_update",
      entityType: "app_settings",
      entityId: "kta_number_format",
      before: { ...beforeState.config },
      after: { ...afterState.config },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });

    return afterState;
  }
}

export const settingsService = new SettingsService();

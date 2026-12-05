/**
 * src/modules/settings/index.ts
 * Public API modul Pengaturan Sistem Yayasan.
 */

export type {
  KtaFormatWithSequence,
  KtaNumberFormatConfig,
} from "./schemas/kta-format.schema";
export type { SettingsActorContext } from "./services/settings.service";
export type { SettingsMutationResult } from "./actions/settings.action";

export {
  KTA_NUMBER_FORMAT_KEY,
  ALLOWED_KTA_TOKENS,
  DEFAULT_KTA_NUMBER_FORMAT,
  ktaNumberFormatSchema,
  parseKtaFormatJson,
  formatKtaNumber,
} from "./schemas/kta-format.schema";

export { settingsService, SettingsService } from "./services/settings.service";
export { updateKtaFormatAction } from "./actions/settings.action";
export { SystemSettingsView } from "./components/SystemSettingsView";

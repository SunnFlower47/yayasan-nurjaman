export type ExportCellInput = string | number | bigint | null | undefined;

export interface ExportDocumentInput {
  title: string;
  subtitle?: string | undefined;
  sheetName: string;
  headers: string[];
  rows: ExportCellInput[][];
}

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function neutralizeFormulaString(raw: string): string {
  return FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
}

export function formatCellText(val: ExportCellInput): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "bigint") return val.toString();
  if (typeof val === "number") return Number.isFinite(val) ? String(val) : "";
  return neutralizeFormulaString(val);
}

function isAllowedXmlChar(code: number): boolean {
  return code === 9 || code === 10 || code === 13 || code >= 32;
}

export function stripInvalidXmlChars(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i += 1) {
    if (isAllowedXmlChar(raw.charCodeAt(i))) out += raw[i];
  }
  return out;
}

export function escapeXmlText(raw: string): string {
  return stripInvalidXmlChars(raw)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function toWinAnsiSafe(raw: string): string {
  return raw
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?");
}

export function formatJakartaTimestamp(): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

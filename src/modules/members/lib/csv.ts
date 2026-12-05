export const MAX_IMPORT_CSV_BYTES = 5 * 1024 * 1024;
export const MAX_IMPORT_CSV_ROWS = 5000;

export const MEMBER_IMPORT_HEADERS = [
  "full_name",
  "gender",
  "birth_place",
  "birth_date",
  "nik",
  "address",
  "phone",
  "email",
  "joined_on",
  "kta_no",
  "notes",
] as const;

export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const raw = String(value);
  if (raw.length === 0) return "";
  const isFormulaRisk = /^[=+\-@\t\r]/.test(raw) || /^\s+[=+\-@]/.test(raw);
  return isFormulaRisk ? `'${raw}` : raw;
}

export function formatCsvField(value: unknown): string {
  const safe = sanitizeCsvCell(value);
  if (!/[",\r\n]/.test(safe)) return safe;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildCsvString(headers: readonly string[], rows: unknown[][]): string {
  const lines = [headers, ...rows].map((row) =>
    row.map((cell) => formatCsvField(cell)).join(",")
  );
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function generateMemberImportTemplateCsv(): string {
  return buildCsvString(MEMBER_IMPORT_HEADERS, [
    [
      "Budi Santoso",
      "L",
      "Purwakarta",
      "1985-05-12",
      "3214011205850001",
      "Jl. Raya Bongas No. 10, Purwakarta",
      "081234567890",
      "budi.santoso@contoh.id",
      "2026-01-15",
      "",
      "Pengurus bidang sosial",
    ],
    [
      "Siti Aminah",
      "P",
      "Bandung",
      "1990-08-21",
      "",
      "Kec. Sukatani, Purwakarta",
      "081987654321",
      "",
      "2026-02-01",
      "KTA-YNBP-0102",
      "Relawan pendidikan (NIK opsional)",
    ],
  ]);
}

interface CsvScanState {
  rows: string[][];
  row: string[];
  field: string;
  inQuotes: boolean;
}

function flushRow(state: CsvScanState): void {
  state.row.push(state.field);
  state.field = "";
  const hasContent = state.row.some((c) => c.trim().length > 0);
  if (hasContent) state.rows.push(state.row);
  state.row = [];
}

function stepQuotedChar(text: string, i: number, state: CsvScanState): number {
  const ch = text[i];
  if (ch === '"' && text[i + 1] === '"') {
    state.field += '"';
    return i + 1;
  }
  if (ch === '"') {
    state.inQuotes = false;
    return i;
  }
  state.field += ch;
  return i;
}

function stepPlainChar(text: string, i: number, state: CsvScanState): number {
  const ch = text[i];
  if (ch === '"') {
    state.inQuotes = true;
  } else if (ch === ",") {
    state.row.push(state.field);
    state.field = "";
  } else if (ch === "\r" || ch === "\n") {
    flushRow(state);
    if (ch === "\r" && text[i + 1] === "\n") return i + 1;
  } else {
    state.field += ch;
  }
  return i;
}

export function parseCsvRecords(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, "");
  const state: CsvScanState = { rows: [], row: [], field: "", inQuotes: false };

  for (let i = 0; i < text.length; i++) {
    i = state.inQuotes ? stepQuotedChar(text, i, state) : stepPlainChar(text, i, state);
  }
  if (state.inQuotes) {
    throw new Error(
      "Format CSV tidak valid: terdapat tanda kutip ganda yang belum ditutup."
    );
  }
  if (state.field.length > 0 || state.row.length > 0) {
    flushRow(state);
  }
  return state.rows;
}

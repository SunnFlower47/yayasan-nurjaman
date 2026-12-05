import { computeNikBlindIndex, maskNik } from "@/lib/crypto";
import { ValidationError } from "@/lib/errors";
import { MAX_IMPORT_CSV_ROWS, parseCsvRecords } from "./csv";
import { csvImportRowSchema } from "../schemas/import-export-schemas";
import type { CsvImportPreviewRow, SanitizedImportIssue } from "../types";

export interface PreparedImportMemberRow {
  rowNumber: number;
  fullName: string;
  gender: "L" | "P" | null;
  birthPlace: string | null;
  birthDate: string | null;
  nik: string | null;
  nikBlindIndex: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  joinedOn: string;
  ktaNo: string | null;
  notes: string | null;
}

interface ParsedRowCandidate {
  rowNumber: number;
  rawFullName: string;
  rawJoinedOn: string;
  data?: PreparedImportMemberRow;
  issue?: SanitizedImportIssue;
}

function mapCsvRowObject(
  headers: string[],
  cells: string[]
): Record<string, string | undefined> {
  const index = new Map(headers.map((h, i) => [h.trim().toLowerCase(), i]));
  const pick = (name: string) => {
    const idx = index.get(name);
    return idx === undefined ? undefined : (cells[idx] ?? "");
  };
  return {
    fullName: pick("full_name") ?? "",
    gender: pick("gender"),
    birthPlace: pick("birth_place"),
    birthDate: pick("birth_date"),
    nik: pick("nik"),
    address: pick("address"),
    phone: pick("phone"),
    email: pick("email"),
    joinedOn: pick("joined_on") ?? "",
    ktaNo: pick("kta_no"),
    notes: pick("notes"),
  };
}

function findRowConflict(
  row: { nikBlindIndex: string | null; ktaNo: string | null },
  seenNik: Set<string>,
  seenKta: Set<string>,
  dbConflicts: { existingNikHashes: Set<string>; existingKtaNos: Set<string> }
): { field: string; message: string } | null {
  if (row.nikBlindIndex && seenNik.has(row.nikBlindIndex)) {
    return { field: "nik", message: "NIK duplikat di dalam berkas CSV." };
  }
  if (row.nikBlindIndex && dbConflicts.existingNikHashes.has(row.nikBlindIndex)) {
    return {
      field: "nik",
      message: "NIK sudah terdaftar pada anggota aktif lain (dilewati).",
    };
  }
  if (row.ktaNo && seenKta.has(row.ktaNo)) {
    return { field: "kta_no", message: "Nomor KTA duplikat di dalam berkas CSV." };
  }
  if (row.ktaNo && dbConflicts.existingKtaNos.has(row.ktaNo)) {
    return { field: "kta_no", message: "Nomor KTA sudah digunakan anggota aktif lain." };
  }
  return null;
}

export function parseAndCheckCsvHeaders(csvText: string): {
  headerRow: string[];
  dataRows: string[][];
} {
  const records = parseCsvRecords(csvText);
  if (records.length < 2) {
    throw new ValidationError("Berkas CSV minimal harus memuat header dan 1 baris data.");
  }
  const headerRow = records[0] ?? [];
  const normHeaders = headerRow.map((h) => h.trim().toLowerCase());
  for (const reqCol of ["full_name", "joined_on"] as const) {
    if (!normHeaders.includes(reqCol)) {
      throw new ValidationError(`Kolom wajib "${reqCol}" tidak ditemukan di header CSV.`);
    }
  }
  const dataRows = records.slice(1);
  if (dataRows.length > MAX_IMPORT_CSV_ROWS) {
    throw new ValidationError(
      `Jumlah baris melebihi batas maksimal ${MAX_IMPORT_CSV_ROWS} baris per impor.`
    );
  }
  return { headerRow, dataRows };
}

function validateSingleCandidate(
  rowNumber: number,
  rawObj: Record<string, string | undefined>
): ParsedRowCandidate {
  const parsed = csvImportRowSchema.safeParse(rawObj);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      rowNumber,
      rawFullName: String(rawObj["fullName"] || "-"),
      rawJoinedOn: String(rawObj["joinedOn"] || "-"),
      issue: {
        rowNumber,
        field: String(first?.path[0] ?? "row"),
        message: first?.message || "Data baris tidak memenuhi validasi.",
      },
    };
  }
  const nikBlindIndex = parsed.data.nik ? computeNikBlindIndex(parsed.data.nik) : null;
  return {
    rowNumber,
    rawFullName: parsed.data.fullName,
    rawJoinedOn: parsed.data.joinedOn,
    data: { rowNumber, ...parsed.data, nikBlindIndex },
  };
}

export function validateRawCsvRows(headerRow: string[], dataRows: string[][]) {
  const candidates: ParsedRowCandidate[] = [];
  const blindIndexes: string[] = [];
  const ktaNos: string[] = [];

  for (let i = 0; i < dataRows.length; i++) {
    const rawObj = mapCsvRowObject(headerRow, dataRows[i] ?? []);
    const candidate = validateSingleCandidate(i + 2, rawObj);
    if (candidate.data?.nikBlindIndex) blindIndexes.push(candidate.data.nikBlindIndex);
    if (candidate.data?.ktaNo) ktaNos.push(candidate.data.ktaNo);
    candidates.push(candidate);
  }
  return { candidates, blindIndexes, ktaNos };
}

export function resolveConflictsAndBuildPreview(
  candidates: ParsedRowCandidate[],
  dbConflicts: { existingNikHashes: Set<string>; existingKtaNos: Set<string> }
) {
  const seenNik = new Set<string>();
  const seenKta = new Set<string>();
  const validRows: PreparedImportMemberRow[] = [];
  const errors: SanitizedImportIssue[] = [];
  const previewRows: CsvImportPreviewRow[] = [];

  for (const item of candidates) {
    if (!item.data) {
      if (item.issue) errors.push(item.issue);
      previewRows.push({
        rowNumber: item.rowNumber,
        fullName: item.rawFullName,
        joinedOn: item.rawJoinedOn,
        maskedNik: null,
        ktaNo: null,
        valid: false,
        errorMessage: item.issue?.message ?? "Tidak valid",
      });
      continue;
    }

    const conflict = findRowConflict(item.data, seenNik, seenKta, dbConflicts);
    const maskedNik = item.data.nik ? maskNik(item.data.nik) : null;
    if (conflict) {
      errors.push({ rowNumber: item.rowNumber, ...conflict });
      previewRows.push({
        rowNumber: item.rowNumber,
        fullName: item.data.fullName,
        joinedOn: item.data.joinedOn,
        maskedNik,
        ktaNo: item.data.ktaNo,
        valid: false,
        errorMessage: conflict.message,
      });
      continue;
    }

    if (item.data.nikBlindIndex) seenNik.add(item.data.nikBlindIndex);
    if (item.data.ktaNo) seenKta.add(item.data.ktaNo);
    validRows.push(item.data);
    previewRows.push({
      rowNumber: item.rowNumber,
      fullName: item.data.fullName,
      joinedOn: item.data.joinedOn,
      maskedNik,
      ktaNo: item.data.ktaNo,
      valid: true,
      errorMessage: null,
    });
  }
  return { validRows, errors, previewRows };
}

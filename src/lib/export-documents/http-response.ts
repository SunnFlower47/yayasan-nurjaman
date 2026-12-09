import { NextResponse } from "next/server";
import { buildDocxBuffer } from "./docx-builder";
import { buildPdfBuffer } from "./pdf-builder";
import { formatCellText, type ExportDocumentInput } from "./sanitize";
import { buildXlsxBuffer } from "./xlsx-builder";

export type DocumentExportFormat = "csv" | "xlsx" | "pdf" | "docx";

const CONTENT_TYPES: Record<DocumentExportFormat, string> = {
  csv: "text/csv; charset=utf-8",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function escapeCsvField(raw: string): string {
  const needsQuotes =
    raw.includes(",") || raw.includes('"') || raw.includes("\n") || raw.includes("\r");
  return needsQuotes ? `"${raw.replaceAll('"', '""')}"` : raw;
}

function buildCsvBuffer(input: ExportDocumentInput): Buffer {
  const headerLine = input.headers.map((h) => escapeCsvField(h)).join(",");
  const dataLines = input.rows.map((row) =>
    input.headers.map((_, idx) => escapeCsvField(formatCellText(row[idx]))).join(",")
  );
  return Buffer.from(`\uFEFF${[headerLine, ...dataLines].join("\r\n")}`, "utf-8");
}

export async function buildExportHttpResponse(params: {
  input: ExportDocumentInput;
  format: DocumentExportFormat;
  fileBaseName: string;
}): Promise<NextResponse> {
  let bodyBuffer: Buffer;
  if (params.format === "csv") bodyBuffer = buildCsvBuffer(params.input);
  else if (params.format === "xlsx") bodyBuffer = await buildXlsxBuffer(params.input);
  else if (params.format === "pdf") bodyBuffer = await buildPdfBuffer(params.input);
  else bodyBuffer = await buildDocxBuffer(params.input);

  return new NextResponse(new Uint8Array(bodyBuffer), {
    status: 200,
    headers: {
      "Content-Type": CONTENT_TYPES[params.format],
      "Content-Disposition": `attachment; filename="${params.fileBaseName}.${params.format}"`,
      "Cache-Control": "private, no-cache, no-store, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

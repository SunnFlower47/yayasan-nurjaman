import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import {
  buildDocxBuffer,
  buildPdfBuffer,
  buildXlsxBuffer,
  neutralizeFormulaString,
  type ExportDocumentInput,
} from "@/lib/export-documents";

const SAMPLE_DOC: ExportDocumentInput = {
  title: "Laporan Uji Yayasan",
  subtitle: "Periode Januari 2026",
  sheetName: "Data Uji",
  headers: ["No", "Nama", "Nominal", "Catatan"],
  rows: [
    ["1", "Budi Santoso", "Rp 1.250.000", "=CMD|' /C calc'!A0"],
    ["2", "Siti Aminah — Pengurus", "-50000", "+SUM(A1:A2)"],
    ["3", "@AdminCheck", "100", "Normal & Aman <script>"],
  ],
};

describe("Unit Export Documents (XLSX, PDF, DOCX & Sanitasi Formula)", () => {
  it("menetralkan seluruh karakter awal formula spreadsheet", () => {
    expect(neutralizeFormulaString("=1+1")).toBe("'=1+1");
    expect(neutralizeFormulaString("+2+3")).toBe("'+2+3");
    expect(neutralizeFormulaString("-4*5")).toBe("'-4*5");
    expect(neutralizeFormulaString("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(neutralizeFormulaString("Budi")).toBe("Budi");
  });

  it("menghasilkan berkas XLSX valid dengan sel formula ternetralisir", async () => {
    const buf = await buildXlsxBuffer(SAMPLE_DOC);
    expect(buf.subarray(0, 2).toString("utf8")).toBe("PK");

    const zip = await JSZip.loadAsync(buf);
    const sheetXml = await zip.file("xl/worksheets/sheet1.xml")?.async("string");
    expect(sheetXml).toBeTruthy();
    expect(sheetXml).toContain("Laporan Uji Yayasan");
    expect(sheetXml).toContain("&apos;=");
    expect(sheetXml).toContain("&apos;+SUM(A1:A2)");
    expect(sheetXml).toContain("&apos;@AdminCheck");
    expect(sheetXml).not.toContain("<script>");
  });

  it("menghasilkan berkas PDF valid (%PDF-) dan aman terhadap karakter Unicode", async () => {
    const buf = await buildPdfBuffer(SAMPLE_DOC);
    expect(buf.subarray(0, 5).toString("utf8")).toBe("%PDF-");
    expect(buf.length).toBeGreaterThan(500);
  });

  it("menghasilkan berkas Word DOCX valid dengan tabel dokumen", async () => {
    const buf = await buildDocxBuffer(SAMPLE_DOC);
    expect(buf.subarray(0, 2).toString("utf8")).toBe("PK");

    const zip = await JSZip.loadAsync(buf);
    const docXml = await zip.file("word/document.xml")?.async("string");
    expect(docXml).toBeTruthy();
    expect(docXml).toContain("Laporan Uji Yayasan");
    expect(docXml).toContain("Budi Santoso");
  });
});

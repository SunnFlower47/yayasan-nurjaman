import JSZip from "jszip";
import {
  escapeXmlText,
  formatCellText,
  type ExportCellInput,
  type ExportDocumentInput,
} from "./sanitize";

const CONTENT_TYPES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

const ROOT_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

const WORKBOOK_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="10"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF064E3B"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE6F4EC"/></patternFill></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
</styleSheet>`;

function colLetter(index: number): string {
  let n = index + 1;
  let s = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function buildCellXml(ref: string, value: ExportCellInput, styleIdx = 0): string {
  const sAttr = styleIdx > 0 ? ` s="${styleIdx}"` : "";
  if (typeof value === "number" && Number.isFinite(value)) {
    return `<c r="${ref}"${sAttr} t="n"><v>${value}</v></c>`;
  }
  const text = escapeXmlText(formatCellText(value));
  return `<c r="${ref}"${sAttr} t="inlineStr"><is><t>${text}</t></is></c>`;
}

function buildRowXml(rowNum: number, values: ExportCellInput[], styleIdx = 0): string {
  const cells = values.map((v, i) =>
    buildCellXml(`${colLetter(i)}${rowNum}`, v, styleIdx)
  );
  return `<row r="${rowNum}">${cells.join("")}</row>`;
}

function buildColWidths(headers: string[], rows: ExportCellInput[][]): string {
  const cols = headers.map((h, colIdx) => {
    let maxLen = h.length + 2;
    for (const row of rows.slice(0, 100)) {
      const len = formatCellText(row[colIdx]).length + 2;
      if (len > maxLen) maxLen = len;
    }
    const width = Math.min(42, Math.max(12, maxLen));
    return `<col min="${colIdx + 1}" max="${colIdx + 1}" width="${width}" customWidth="1"/>`;
  });
  return `<cols>${cols.join("")}</cols>`;
}

export async function buildXlsxBuffer(input: ExportDocumentInput): Promise<Buffer> {
  const safeSheet = escapeXmlText(input.sheetName.slice(0, 31) || "Data");
  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="${safeSheet}" sheetId="1" r:id="rId1"/></sheets>
</workbook>`;

  const sheetRows: string[] = [
    buildRowXml(1, [input.title], 1),
    ...(input.subtitle ? [buildRowXml(2, [input.subtitle])] : []),
    buildRowXml(input.subtitle ? 4 : 3, input.headers, 1),
  ];
  const dataStartRow = input.subtitle ? 5 : 4;
  input.rows.forEach((row, idx) => {
    sheetRows.push(buildRowXml(dataStartRow + idx, row));
  });

  const worksheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${buildColWidths(input.headers, input.rows)}
  <sheetData>${sheetRows.join("")}</sheetData>
</worksheet>`;

  const zip = new JSZip();
  zip.file("[Content_Types].xml", CONTENT_TYPES_XML);
  zip.file("_rels/.rels", ROOT_RELS_XML);
  zip.file("xl/workbook.xml", workbookXml);
  zip.file("xl/_rels/workbook.xml.rels", WORKBOOK_RELS_XML);
  zip.file("xl/styles.xml", STYLES_XML);
  zip.file("xl/worksheets/sheet1.xml", worksheetXml);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

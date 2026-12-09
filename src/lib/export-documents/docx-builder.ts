import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import {
  formatCellText,
  formatJakartaTimestamp,
  stripInvalidXmlChars,
  type ExportDocumentInput,
} from "./sanitize";

const CELL_BORDER = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: "D1D5DB",
};

function makeCell(text: string, isHeader = false): TableCell {
  return new TableCell({
    ...(isHeader
      ? { shading: { fill: "E6F4EC", type: ShadingType.CLEAR, color: "auto" } }
      : {}),
    borders: {
      top: CELL_BORDER,
      bottom: CELL_BORDER,
      left: CELL_BORDER,
      right: CELL_BORDER,
    },
    children: [
      new Paragraph({
        spacing: { before: 40, after: 40 },
        children: [
          new TextRun({
            text: stripInvalidXmlChars(text),
            bold: isHeader,
            size: isHeader ? 18 : 17,
            color: isHeader ? "064E3B" : "111827",
          }),
        ],
      }),
    ],
  });
}

export async function buildDocxBuffer(input: ExportDocumentInput): Promise<Buffer> {
  const headerRow = new TableRow({
    tableHeader: true,
    children: input.headers.map((h) => makeCell(h, true)),
  });

  const bodyRows = input.rows.map(
    (row) =>
      new TableRow({
        children: input.headers.map((_, idx) => makeCell(formatCellText(row[idx]))),
      })
  );

  const metaLine = input.subtitle
    ? `${input.subtitle} • Dicetak ${formatJakartaTimestamp()} WIB`
    : `Dicetak ${formatJakartaTimestamp()} WIB`;

  const doc = new Document({
    sections: [
      {
        properties: {
          page: { size: { orientation: PageOrientation.LANDSCAPE } },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: "YAYASAN NURJAMAN BONGAS PURWAKARTA",
                bold: true,
                size: 18,
                color: "047857",
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: stripInvalidXmlChars(input.title),
                bold: true,
                size: 28,
                color: "111827",
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: stripInvalidXmlChars(metaLine),
                size: 18,
                color: "4B5563",
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [headerRow, ...bodyRows],
          }),
        ],
      },
    ],
  });

  return Packer.toBuffer(doc);
}

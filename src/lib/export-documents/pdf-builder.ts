import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import {
  formatCellText,
  formatJakartaTimestamp,
  toWinAnsiSafe,
  type ExportDocumentInput,
} from "./sanitize";

const PAGE_WIDTH = 841.89;
const PAGE_HEIGHT = 595.28;
const MARGIN_X = 32;
const USABLE_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const HEADER_GREEN = rgb(0.024, 0.306, 0.231);
const LIGHT_BG = rgb(0.95, 0.97, 0.96);
const BORDER_COLOR = rgb(0.84, 0.86, 0.85);
const TEXT_DARK = rgb(0.08, 0.09, 0.1);
const TEXT_MUTED = rgb(0.38, 0.4, 0.43);

function fitCellText(raw: string, maxChars: number): string {
  const safe = toWinAnsiSafe(raw).replace(/\s+/g, " ").trim();
  if (safe.length <= maxChars) return safe;
  return maxChars > 3 ? `${safe.slice(0, maxChars - 2)}..` : safe.slice(0, maxChars);
}

function drawTableHeader(params: {
  page: PDFPage;
  y: number;
  headers: string[];
  colWidth: number;
  maxChars: number;
  boldFont: PDFFont;
}): number {
  const { page, y, headers, colWidth, maxChars, boldFont } = params;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - 18,
    width: USABLE_WIDTH,
    height: 20,
    color: LIGHT_BG,
    borderColor: BORDER_COLOR,
    borderWidth: 0.6,
  });
  headers.forEach((h, i) => {
    page.drawText(fitCellText(h, maxChars), {
      x: MARGIN_X + i * colWidth + 4,
      y: y - 12,
      size: 7.5,
      font: boldFont,
      color: HEADER_GREEN,
    });
  });
  return y - 22;
}

function drawBanner(params: {
  page: PDFPage;
  title: string;
  subtitle: string;
  boldFont: PDFFont;
  regularFont: PDFFont;
}): number {
  const { page, title, subtitle, boldFont, regularFont } = params;
  page.drawText("YAYASAN NURJAMAN BONGAS PURWAKARTA", {
    x: MARGIN_X,
    y: PAGE_HEIGHT - 34,
    size: 8.5,
    font: boldFont,
    color: HEADER_GREEN,
  });
  page.drawText(toWinAnsiSafe(title), {
    x: MARGIN_X,
    y: PAGE_HEIGHT - 50,
    size: 13,
    font: boldFont,
    color: TEXT_DARK,
  });
  page.drawText(toWinAnsiSafe(subtitle), {
    x: MARGIN_X,
    y: PAGE_HEIGHT - 64,
    size: 8,
    font: regularFont,
    color: TEXT_MUTED,
  });
  return PAGE_HEIGHT - 78;
}

export async function buildPdfBuffer(input: ExportDocumentInput): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const regularFont = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
  const colCount = Math.max(1, input.headers.length);
  const colWidth = USABLE_WIDTH / colCount;
  const maxChars = Math.max(6, Math.floor((colWidth - 6) / 4.2));
  const subtitle = input.subtitle
    ? `${input.subtitle} | Dicetak ${formatJakartaTimestamp()} WIB`
    : `Dicetak ${formatJakartaTimestamp()} WIB`;

  let page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = drawBanner({ page, title: input.title, subtitle, boldFont, regularFont });
  y = drawTableHeader({
    page,
    y,
    headers: input.headers,
    colWidth,
    maxChars,
    boldFont,
  });

  for (const row of input.rows) {
    if (y < 46) {
      page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      y = drawTableHeader({
        page,
        y: PAGE_HEIGHT - 34,
        headers: input.headers,
        colWidth,
        maxChars,
        boldFont,
      });
    }
    page.drawLine({
      start: { x: MARGIN_X, y: y - 14 },
      end: { x: MARGIN_X + USABLE_WIDTH, y: y - 14 },
      thickness: 0.4,
      color: BORDER_COLOR,
    });
    input.headers.forEach((_, idx) => {
      page.drawText(fitCellText(formatCellText(row[idx]), maxChars), {
        x: MARGIN_X + idx * colWidth + 4,
        y: y - 10,
        size: 7.2,
        font: regularFont,
        color: TEXT_DARK,
      });
    });
    y -= 16;
  }

  const totalPages = doc.getPageCount();
  doc.getPages().forEach((pg, idx) => {
    pg.drawText(`Halaman ${idx + 1} dari ${totalPages}`, {
      x: PAGE_WIDTH - MARGIN_X - 90,
      y: 18,
      size: 7.5,
      font: regularFont,
      color: TEXT_MUTED,
    });
  });

  const bytes = await doc.save();
  return Buffer.from(bytes);
}

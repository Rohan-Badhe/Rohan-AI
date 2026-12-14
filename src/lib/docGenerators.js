import ExcelJS from "exceljs";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  ShadingType,
  Footer,
  Header,
  PageNumber,
} from "docx";
import PptxGenJS from "pptxgenjs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

function sanitizeFileName(name, ext) {
  const base = String(name || "document")
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "document";
  const cleanExt = ext.startsWith(".") ? ext : `.${ext}`;
  return `${base}${cleanExt}`;
}

function hexToRgbNorm(hex) {
  const clean = String(hex || "#6D28D9").replace("#", "");
  const full = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0.43, g: 0.16, b: 0.85 };
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

function hexClean(hex, fallback = "6D28D9") {
  const clean = String(hex || fallback).replace("#", "").toUpperCase();
  return /^[0-9A-F]{6}$/.test(clean) ? clean : fallback;
}

/* ==================== EXCEL (.xlsx) ==================== */
export async function generateExcelWorkbook({
  fileName = "spreadsheet",
  title = "Workbook",
  accentColor = "#4F46E5",
  sheets = [],
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Rohan AI";
  workbook.created = new Date();

  const headerHex = hexClean(accentColor, "4F46E5");
  const safeSheets = Array.isArray(sheets) && sheets.length > 0
    ? sheets
    : [{ name: "Sheet1", columns: ["Item", "Value"], rows: [["Sample", 0]] }];

  const previewSheets = [];

  safeSheets.forEach((sheetSpec, idx) => {
    const rawName = String(sheetSpec?.name || `Sheet${idx + 1}`)
      .replace(/[\\/?*[\]:]/g, " ")
      .trim()
      .slice(0, 31) || `Sheet${idx + 1}`;
    const ws = workbook.addWorksheet(rawName);

    const rawCols = Array.isArray(sheetSpec?.columns) ? sheetSpec.columns : [];
    const headers = rawCols.map((c) => (typeof c === "string" ? c : c?.header || c?.name || ""));
    const rows = Array.isArray(sheetSpec?.rows) ? sheetSpec.rows : [];

    // Determine column count
    const colCount = Math.max(
      headers.length,
      ...rows.map((r) => (Array.isArray(r) ? r.length : 0)),
      1
    );

    const finalHeaders = Array.from({ length: colCount }, (_, i) => headers[i] || `Column ${i + 1}`);

    // Title banner row if provided
    let startRow = 1;
    if (sheetSpec?.title || (idx === 0 && title)) {
      const sheetTitle = String(sheetSpec?.title || title);
      ws.mergeCells(1, 1, 1, colCount);
      const titleCell = ws.getCell(1, 1);
      titleCell.value = sheetTitle;
      titleCell.font = { name: "Calibri", size: 14, bold: true, color: { argb: `FF${headerHex}` } };
      titleCell.alignment = { vertical: "middle", horizontal: "left" };
      ws.getRow(1).height = 28;
      startRow = 3;
    }

    // Header row
    const headerRow = ws.getRow(startRow);
    headerRow.height = 24;
    finalHeaders.forEach((h, cIdx) => {
      const cell = headerRow.getCell(cIdx + 1);
      cell.value = h;
      cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: `FF${headerHex}` } };
      cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
      cell.border = {
        top: { style: "thin", color: { argb: "FFD1D5DB" } },
        bottom: { style: "medium", color: { argb: `FF${headerHex}` } },
        left: { style: "thin", color: { argb: "FFD1D5DB" } },
        right: { style: "thin", color: { argb: "FFD1D5DB" } },
      };
    });

    // Data rows
    const previewRows = [];
    rows.forEach((rowArr, rIdx) => {
      const row = ws.getRow(startRow + 1 + rIdx);
      row.height = 20;
      const arr = Array.isArray(rowArr) ? rowArr : [rowArr];
      const isTotal = sheetSpec?.hasTotalRow && rIdx === rows.length - 1;
      const previewRow = [];

      for (let cIdx = 0; cIdx < colCount; cIdx++) {
        const rawVal = arr[cIdx] ?? "";
        const cell = row.getCell(cIdx + 1);

        if (typeof rawVal === "string" && rawVal.startsWith("=")) {
          cell.value = { formula: rawVal.slice(1) };
          previewRow.push(rawVal);
        } else {
          cell.value = rawVal;
          previewRow.push(rawVal === null || rawVal === undefined ? "" : String(rawVal));
        }

        cell.font = { name: "Calibri", size: 10.5, bold: Boolean(isTotal), color: { argb: "FF1F2937" } };
        if (isTotal) {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0E7FF" } };
        } else if (rIdx % 2 === 1) {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
        }
        cell.border = {
          top: { style: isTotal ? "thin" : "hair", color: { argb: "FFE2E8F0" } },
          bottom: { style: isTotal ? "double" : "thin", color: { argb: "FFE2E8F0" } },
          left: { style: "thin", color: { argb: "FFE2E8F0" } },
          right: { style: "thin", color: { argb: "FFE2E8F0" } },
        };
        cell.alignment = {
          vertical: "middle",
          horizontal: typeof rawVal === "number" ? "right" : "left",
          wrapText: true,
        };
      }
      previewRows.push(previewRow);
    });

    // Auto-width columns
    for (let cIdx = 0; cIdx < colCount; cIdx++) {
      let maxLen = String(finalHeaders[cIdx] || "").length;
      rows.forEach((r) => {
        const val = Array.isArray(r) ? r[cIdx] : "";
        const len = String(val ?? "").length;
        if (len > maxLen) maxLen = len;
      });
      const colObj = rawCols[cIdx];
      const explicitW = typeof colObj === "object" && colObj?.width ? Number(colObj.width) : 0;
      ws.getColumn(cIdx + 1).width = explicitW || Math.min(44, Math.max(13, maxLen + 4));
    }

    // Freeze header & auto-filter
    ws.views = [{ state: "frozen", ySplit: startRow }];
    if (rows.length > 0) {
      ws.autoFilter = {
        from: { row: startRow, column: 1 },
        to: { row: startRow, column: colCount },
      };
    }

    previewSheets.push({
      name: rawName,
      headers: finalHeaders,
      rows: previewRows.slice(0, 60),
      totalRows: rows.length,
    });
  });

  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  const finalName = sanitizeFileName(fileName, ".xlsx");

  return {
    kind: "excel",
    fileName: finalName,
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    base64: buffer.toString("base64"),
    size: buffer.length,
    title,
    meta: `${previewSheets.length} ${previewSheets.length === 1 ? "sheet" : "sheets"} · ${previewSheets.reduce((a, s) => a + s.totalRows, 0)} rows`,
    previewData: { type: "excel", title, sheets: previewSheets },
  };
}

/* ==================== WORD (.docx) ==================== */
function parseInlineRuns(text, baseColor = "1F2937") {
  const str = String(text || "");
  const tokens = str.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return tokens
    .filter(Boolean)
    .map((tok) => {
      if (tok.startsWith("**") && tok.endsWith("**")) {
        return new TextRun({ text: tok.slice(2, -2), bold: true, color: baseColor });
      }
      if (tok.startsWith("*") && tok.endsWith("*")) {
        return new TextRun({ text: tok.slice(1, -1), italics: true, color: baseColor });
      }
      if (tok.startsWith("`") && tok.endsWith("`")) {
        return new TextRun({ text: tok.slice(1, -1), font: "Consolas", color: "4F46E5" });
      }
      return new TextRun({ text: tok, color: baseColor });
    });
}

export async function generateWordDocument({
  fileName = "document",
  title = "Document",
  subtitle = "",
  author = "Rohan AI",
  accentColor = "#4F46E5",
  sections = [],
}) {
  const accentHex = hexClean(accentColor, "4F46E5");
  const children = [];

  // Title banner
  children.push(
    new Paragraph({
      spacing: { after: subtitle ? 80 : 200 },
      border: { bottom: { color: accentHex, size: 18, style: BorderStyle.SINGLE } },
      children: [
        new TextRun({
          text: String(title),
          bold: true,
          size: 40,
          color: accentHex,
          font: "Calibri",
        }),
      ],
    })
  );

  if (subtitle) {
    children.push(
      new Paragraph({
        spacing: { before: 60, after: 220 },
        children: [
          new TextRun({
            text: String(subtitle),
            size: 22,
            color: "64748B",
            italics: true,
          }),
        ],
      })
    );
  }

  const safeSections = Array.isArray(sections) ? sections : [];
  for (const sec of safeSections) {
    if (!sec || typeof sec !== "object") continue;
    const type = sec.type || "paragraph";

    if (type === "heading") {
      const lvl = sec.level === 1 ? HeadingLevel.HEADING_1 : sec.level === 3 ? HeadingLevel.HEADING_3 : HeadingLevel.HEADING_2;
      children.push(
        new Paragraph({
          heading: lvl,
          spacing: { before: 240, after: 100 },
          children: [
            new TextRun({
              text: String(sec.text || ""),
              bold: true,
              size: sec.level === 1 ? 30 : sec.level === 3 ? 22 : 26,
              color: sec.level === 1 ? accentHex : "0F172A",
            }),
          ],
        })
      );
    } else if (type === "paragraph") {
      children.push(
        new Paragraph({
          spacing: { after: 140, line: 276 },
          children: parseInlineRuns(sec.text || ""),
        })
      );
    } else if (type === "bullets" && Array.isArray(sec.items)) {
      for (const item of sec.items) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 80, line: 260 },
            children: parseInlineRuns(item),
          })
        );
      }
    } else if (type === "numbered" && Array.isArray(sec.items)) {
      sec.items.forEach((item, idx) => {
        children.push(
          new Paragraph({
            spacing: { after: 80, line: 260 },
            indent: { left: 360 },
            children: [
              new TextRun({ text: `${idx + 1}. `, bold: true, color: accentHex }),
              ...parseInlineRuns(item),
            ],
          })
        );
      });
    } else if (type === "callout") {
      children.push(
        new Paragraph({
          spacing: { before: 140, after: 160 },
          indent: { left: 240, right: 240 },
          shading: { type: ShadingType.CLEAR, fill: "F1F5F9" },
          border: { left: { color: accentHex, size: 24, style: BorderStyle.SINGLE } },
          children: [
            ...(sec.title
              ? [new TextRun({ text: `${sec.title}\n`, bold: true, color: accentHex, size: 22 })]
              : []),
            ...parseInlineRuns(sec.text || "", "334155"),
          ],
        })
      );
    } else if (type === "table" && Array.isArray(sec.headers)) {
      const headers = sec.headers.map(String);
      const rows = Array.isArray(sec.rows) ? sec.rows : [];
      const tableRows = [
        new TableRow({
          tableHeader: true,
          children: headers.map(
            (h) =>
              new TableCell({
                shading: { type: ShadingType.CLEAR, fill: accentHex },
                margins: { top: 100, bottom: 100, left: 140, right: 140 },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: h, bold: true, color: "FFFFFF", size: 20 })],
                  }),
                ],
              })
          ),
        }),
        ...rows.map(
          (row, rIdx) =>
            new TableRow({
              children: headers.map((_, cIdx) => {
                const val = Array.isArray(row) ? String(row[cIdx] ?? "") : "";
                return new TableCell({
                  shading: rIdx % 2 === 1 ? { type: ShadingType.CLEAR, fill: "F8FAFC" } : undefined,
                  margins: { top: 80, bottom: 80, left: 140, right: 140 },
                  children: [
                    new Paragraph({
                      children: [new TextRun({ text: val, color: "1E293B", size: 20 })],
                    }),
                  ],
                });
              }),
            })
        ),
      ];

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: tableRows,
        })
      );
      children.push(new Paragraph({ spacing: { after: 140 }, children: [] }));
    } else if (type === "divider") {
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 120 },
          border: { bottom: { color: "CBD5E1", size: 6, style: BorderStyle.SINGLE } },
          children: [],
        })
      );
    }
  }

  const doc = new Document({
    creator: author,
    title,
    sections: [
      {
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [new TextRun({ text: `${title} · Rohan AI`, size: 16, color: "94A3B8" })],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: "Page ", size: 16, color: "94A3B8" }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: "94A3B8" }),
                  new TextRun({ text: " of ", size: 16, color: "94A3B8" }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: "94A3B8" }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const finalName = sanitizeFileName(fileName, ".docx");
  const wordCount = safeSections
    .map((s) => [s.text, ...(s.items || []), ...(s.headers || [])].join(" "))
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return {
    kind: "word",
    fileName: finalName,
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    base64: buffer.toString("base64"),
    size: buffer.length,
    title,
    meta: `${safeSections.length} sections · ~${wordCount} words`,
    previewData: { type: "word", title, subtitle, accentColor: `#${accentHex}`, sections: safeSections },
  };
}

/* ==================== POWERPOINT (.pptx) ==================== */
const PPT_THEMES = {
  violet: { bg: "0F1021", card: "1B1D36", accent: "7C5CFF", accent2: "C026D3", text: "F8FAFC", muted: "A5B4FC", lightBg: "F8F7FF", lightText: "1E1B4B" },
  ocean: { bg: "0A1628", card: "132540", accent: "3B82F6", accent2: "06B6D4", text: "F8FAFC", muted: "93C5FD", lightBg: "F0F9FF", lightText: "0C4A6E" },
  emerald: { bg: "071B15", card: "0F2E24", accent: "10B981", accent2: "84CC16", text: "F8FAFC", muted: "6EE7B7", lightBg: "ECFDF5", lightText: "064E3B" },
  sunset: { bg: "1C0D12", card: "2E161D", accent: "F43F5E", accent2: "F59E0B", text: "FFF7ED", muted: "FDA4AF", lightBg: "FFF1F2", lightText: "881337" },
  slate: { bg: "111827", card: "1F2937", accent: "6366F1", accent2: "22D3EE", text: "F9FAFB", muted: "9CA3AF", lightBg: "F8FAFC", lightText: "0F172A" },
};

export async function generatePowerPointDeck({
  fileName = "presentation",
  title = "Presentation",
  subtitle = "",
  theme = "violet",
  slides = [],
}) {
  const pal = PPT_THEMES[theme] || PPT_THEMES.violet;
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";
  pptx.author = "Rohan AI";
  pptx.title = String(title);

  const safeSlides = Array.isArray(slides) && slides.length > 0
    ? slides
    : [{ layout: "title", title, subtitle: subtitle || "Created with Rohan AI" }];

  safeSlides.forEach((sl, idx) => {
    const s = pptx.addSlide();
    const layout = sl.layout || (idx === 0 ? "title" : "bullets");
    const isDarkSlide = layout === "title" || layout === "quote" || theme === "slate";

    s.background = { color: isDarkSlide ? pal.bg : "FFFFFF" };

    if (layout === "title") {
      // Accent top bar & decorative side shape
      s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.14, fill: { color: pal.accent } });
      s.addShape(pptx.ShapeType.roundRect, { x: 0.9, y: 1.4, w: 1.4, h: 0.12, fill: { color: pal.accent2 }, rectRadius: 0.05 });

      s.addText(String(sl.title || title), {
        x: 0.9, y: 1.75, w: 11.4, h: 2.0,
        fontSize: 40, bold: true, color: pal.text, fontFace: "Calibri", valign: "top",
      });
      if (sl.subtitle || subtitle) {
        s.addText(String(sl.subtitle || subtitle), {
          x: 0.9, y: 3.8, w: 10.5, h: 1.0,
          fontSize: 20, color: pal.muted, fontFace: "Calibri", valign: "top",
        });
      }
      if (Array.isArray(sl.bullets) && sl.bullets.length > 0) {
        s.addText(sl.bullets.map((b) => `• ${b}`).join("\n"), {
          x: 0.9, y: 4.9, w: 10.5, h: 1.6,
          fontSize: 15, color: pal.text, fontFace: "Calibri",
        });
      }
      s.addText("Generated by Rohan AI", {
        x: 0.9, y: 6.85, w: 6, h: 0.35,
        fontSize: 11, color: pal.muted, fontFace: "Calibri",
      });
    } else if (layout === "quote") {
      s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.18, h: 7.5, fill: { color: pal.accent } });
      s.addText(`"${String(sl.quote || sl.title || "")}"`, {
        x: 1.2, y: 2.0, w: 10.9, h: 2.8,
        fontSize: 30, italic: true, bold: true, color: pal.text, align: "center", valign: "middle", fontFace: "Calibri",
      });
      if (sl.subtitle) {
        s.addText(`— ${sl.subtitle}`, {
          x: 1.2, y: 5.0, w: 10.9, h: 0.6,
          fontSize: 18, color: pal.muted, align: "center", fontFace: "Calibri",
        });
      }
    } else {
      // Standard light/slate header bar
      const headingColor = isDarkSlide ? pal.text : pal.lightText;
      const bodyColor = isDarkSlide ? pal.text : "334155";
      const cardFill = isDarkSlide ? pal.card : pal.lightBg;

      s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.1, fill: { color: pal.accent } });
      s.addText(String(sl.title || `Slide ${idx + 1}`), {
        x: 0.75, y: 0.4, w: 11.8, h: 0.7,
        fontSize: 26, bold: true, color: headingColor, fontFace: "Calibri",
      });
      s.addShape(pptx.ShapeType.rect, { x: 0.75, y: 1.15, w: 1.6, h: 0.06, fill: { color: pal.accent2 } });

      if (sl.subtitle) {
        s.addText(String(sl.subtitle), {
          x: 0.75, y: 1.32, w: 11.8, h: 0.45,
          fontSize: 14, color: isDarkSlide ? pal.muted : "64748B", fontFace: "Calibri",
        });
      }

      const contentTop = sl.subtitle ? 1.9 : 1.5;

      if (layout === "two_column") {
        const left = sl.leftColumn || { title: "Highlights", items: sl.bullets?.slice(0, 3) || [] };
        const right = sl.rightColumn || { title: "Details", items: sl.bullets?.slice(3) || [] };

        [
          { col: left, x: 0.75 },
          { col: right, x: 6.85 },
        ].forEach(({ col, x }) => {
          s.addShape(pptx.ShapeType.roundRect, {
            x, y: contentTop, w: 5.7, h: 4.8,
            fill: { color: cardFill }, line: { color: pal.accent, pt: 1 }, rectRadius: 0.12,
          });
          s.addText(String(col.title || ""), {
            x: x + 0.3, y: contentTop + 0.25, w: 5.1, h: 0.5,
            fontSize: 18, bold: true, color: pal.accent, fontFace: "Calibri",
          });
          const items = Array.isArray(col.items) ? col.items : [];
          s.addText(
            items.map((it) => ({ text: String(it), options: { bullet: true, breakLine: true } })),
            { x: x + 0.3, y: contentTop + 0.85, w: 5.1, h: 3.7, fontSize: 15, color: bodyColor, fontFace: "Calibri", valign: "top", paraSpaceAfter: 10 }
          );
        });
      } else if (layout === "cards" && Array.isArray(sl.cards) && sl.cards.length > 0) {
        const cards = sl.cards.slice(0, 4);
        const cols = cards.length <= 2 ? cards.length : 2;
        const rowsN = Math.ceil(cards.length / cols);
        const cardW = cols === 1 ? 11.8 : 5.7;
        const cardH = rowsN === 1 ? 4.4 : 2.25;

        cards.forEach((c, cIdx) => {
          const colI = cIdx % cols;
          const rowI = Math.floor(cIdx / cols);
          const cx = 0.75 + colI * 6.05;
          const cy = contentTop + rowI * 2.45;
          s.addShape(pptx.ShapeType.roundRect, {
            x: cx, y: cy, w: cardW, h: cardH,
            fill: { color: cardFill }, line: { color: pal.accent, pt: 1 }, rectRadius: 0.12,
          });
          if (c.metric || c.value) {
            s.addText(String(c.metric || c.value), {
              x: cx + 0.3, y: cy + 0.2, w: cardW - 0.6, h: 0.65,
              fontSize: 28, bold: true, color: pal.accent, fontFace: "Calibri",
            });
          }
          s.addText(String(c.title || ""), {
            x: cx + 0.3, y: cy + (c.metric || c.value ? 0.85 : 0.25), w: cardW - 0.6, h: 0.45,
            fontSize: 16, bold: true, color: headingColor, fontFace: "Calibri",
          });
          s.addText(String(c.text || c.description || ""), {
            x: cx + 0.3, y: cy + (c.metric || c.value ? 1.3 : 0.75), w: cardW - 0.6, h: cardH - 1.4,
            fontSize: 13.5, color: bodyColor, fontFace: "Calibri", valign: "top",
          });
        });
      } else if (layout === "table" && sl.table && Array.isArray(sl.table.headers)) {
        const tableData = [
          sl.table.headers.map((h) => ({
            text: String(h),
            options: { bold: true, color: "FFFFFF", fill: { color: pal.accent } },
          })),
          ...(sl.table.rows || []).map((r, rIdx) =>
            (Array.isArray(r) ? r : [r]).map((cell) => ({
              text: String(cell ?? ""),
              options: {
                color: "1E293B",
                fill: { color: rIdx % 2 === 1 ? "F1F5F9" : "FFFFFF" },
              },
            }))
          ),
        ];
        s.addTable(tableData, {
          x: 0.75, y: contentTop, w: 11.8,
          fontSize: 13, fontFace: "Calibri",
          border: { pt: 0.5, color: "CBD5E1" },
          margin: 6,
        });
      } else {
        const bullets = Array.isArray(sl.bullets) ? sl.bullets : [];
        s.addShape(pptx.ShapeType.roundRect, {
          x: 0.75, y: contentTop, w: 11.8, h: 4.9,
          fill: { color: cardFill }, rectRadius: 0.14,
        });
        if (bullets.length > 0) {
          s.addText(
            bullets.map((b) => ({ text: String(b), options: { bullet: true, breakLine: true } })),
            {
              x: 1.15, y: contentTop + 0.35, w: 11.0, h: 4.3,
              fontSize: 17, color: bodyColor, fontFace: "Calibri", valign: "top", paraSpaceAfter: 12,
            }
          );
        }
      }

      // Slide footer
      s.addText(`${title}  ·  Slide ${idx + 1} of ${safeSlides.length}`, {
        x: 0.75, y: 6.95, w: 11.8, h: 0.3,
        fontSize: 10, color: isDarkSlide ? pal.muted : "94A3B8", align: "right", fontFace: "Calibri",
      });
    }

    if (sl.notes) {
      s.addNotes(String(sl.notes));
    }
  });

  const buffer = await pptx.write({ outputType: "nodebuffer" });
  const finalName = sanitizeFileName(fileName, ".pptx");

  return {
    kind: "ppt",
    fileName: finalName,
    mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    base64: Buffer.from(buffer).toString("base64"),
    size: buffer.length,
    title,
    meta: `${safeSlides.length} ${safeSlides.length === 1 ? "slide" : "slides"} · 16:9`,
    previewData: {
      type: "ppt",
      title,
      subtitle,
      theme,
      palette: pal,
      slides: safeSlides,
    },
  };
}

/* ==================== PDF (.pdf) ==================== */
function sanitizeWinAnsi(text) {
  return String(text || "")
    .replace(/[—–]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/•/g, "*")
    .replace(/…/g, "...")
    .replace(/₹/g, "INR ")
    .replace(/€/g, "EUR ")
    .replace(/£/g, "GBP ")
    .replace(/→/g, "->")
    .replace(/←/g, "<-")
    .replace(/✓|✔/g, "[x]")
    .replace(/×/g, "x")
    .replace(/[^\x20-\x7E\xA0-\xFF\n\r\t]/g, "");
}

function wrapTextLines(text, font, size, maxWidth) {
  const clean = sanitizeWinAnsi(text);
  const paragraphs = clean.split(/\r?\n/);
  const lines = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push("");
      continue;
    }
    const words = para.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Break long single token if wider than maxWidth
        if (font.widthOfTextAtSize(word, size) > maxWidth) {
          let chunk = "";
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, size) <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export async function generatePdfDocument({
  fileName = "document",
  title = "Document",
  subtitle = "",
  accentColor = "#6D28D9",
  sections = [],
}) {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(sanitizeWinAnsi(title));
  pdfDoc.setCreator("Rohan AI");

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  const { r, g, b } = hexToRgbNorm(accentColor);
  const accent = rgb(r, g, b);
  const darkText = rgb(0.1, 0.12, 0.2);
  const mutedText = rgb(0.42, 0.46, 0.56);
  const borderCol = rgb(0.86, 0.88, 0.93);
  const tintFill = rgb(
    Math.min(1, r * 0.1 + 0.9),
    Math.min(1, g * 0.1 + 0.9),
    Math.min(1, b * 0.1 + 0.9)
  );

  const PAGE_W = 595.28; // A4
  const PAGE_H = 841.89;
  const MARGIN = 48;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const BOTTOM_LIMIT = 56;

  let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;

  const ensureSpace = (needed) => {
    if (y - needed < BOTTOM_LIMIT) {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - MARGIN;
    }
  };

  // Top header block
  page.drawRectangle({ x: 0, y: PAGE_H - 8, width: PAGE_W, height: 8, color: accent });
  const titleLines = wrapTextLines(title, fontBold, 22, CONTENT_W);
  for (const line of titleLines) {
    page.drawText(line, { x: MARGIN, y: y - 20, size: 22, font: fontBold, color: darkText });
    y -= 28;
  }

  if (subtitle) {
    const subLines = wrapTextLines(subtitle, fontItalic, 11.5, CONTENT_W);
    for (const line of subLines) {
      page.drawText(line, { x: MARGIN, y: y - 10, size: 11.5, font: fontItalic, color: mutedText });
      y -= 16;
    }
  }

  y -= 6;
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_W - MARGIN, y }, thickness: 1.5, color: accent });
  y -= 20;

  const safeSections = Array.isArray(sections) ? sections : [];
  for (const sec of safeSections) {
    if (!sec || typeof sec !== "object") continue;
    const type = sec.type || "paragraph";

    if (type === "heading") {
      const sz = sec.level === 1 ? 16 : sec.level === 3 ? 12 : 14;
      const lines = wrapTextLines(sec.text || "", fontBold, sz, CONTENT_W);
      ensureSpace(lines.length * (sz + 6) + 14);
      y -= 8;
      for (const line of lines) {
        page.drawText(line, { x: MARGIN, y: y - sz, size: sz, font: fontBold, color: sec.level === 1 ? accent : darkText });
        y -= sz + 6;
      }
      y -= 4;
    } else if (type === "paragraph") {
      const clean = String(sec.text || "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1");
      const lines = wrapTextLines(clean, fontRegular, 10.5, CONTENT_W);
      for (const line of lines) {
        ensureSpace(16);
        if (line) {
          page.drawText(line, { x: MARGIN, y: y - 11, size: 10.5, font: fontRegular, color: darkText });
        }
        y -= 15.5;
      }
      y -= 6;
    } else if ((type === "bullets" || type === "numbered") && Array.isArray(sec.items)) {
      sec.items.forEach((item, idx) => {
        const clean = String(item || "").replace(/\*\*([^*]+)\*\*/g, "$1");
        const prefix = type === "numbered" ? `${idx + 1}.` : "*";
        const lines = wrapTextLines(clean, fontRegular, 10.5, CONTENT_W - 22);
        ensureSpace(Math.max(18, lines.length * 15));
        page.drawText(prefix, { x: MARGIN + 4, y: y - 11, size: 10.5, font: fontBold, color: accent });
        lines.forEach((line, lIdx) => {
          if (lIdx > 0) ensureSpace(15);
          page.drawText(line, { x: MARGIN + 20, y: y - 11, size: 10.5, font: fontRegular, color: darkText });
          y -= 15;
        });
        y -= 3;
      });
      y -= 5;
    } else if (type === "callout") {
      const bodyLines = wrapTextLines(sec.text || "", fontRegular, 10, CONTENT_W - 26);
      const boxH = (sec.title ? 20 : 0) + bodyLines.length * 14.5 + 18;
      ensureSpace(boxH + 10);
      page.drawRectangle({ x: MARGIN, y: y - boxH, width: CONTENT_W, height: boxH, color: tintFill });
      page.drawRectangle({ x: MARGIN, y: y - boxH, width: 3.5, height: boxH, color: accent });
      let cy = y - 12;
      if (sec.title) {
        page.drawText(sanitizeWinAnsi(sec.title), { x: MARGIN + 14, y: cy - 8, size: 11, font: fontBold, color: accent });
        cy -= 18;
      }
      for (const line of bodyLines) {
        page.drawText(line, { x: MARGIN + 14, y: cy - 8, size: 10, font: fontRegular, color: darkText });
        cy -= 14.5;
      }
      y -= boxH + 12;
    } else if (type === "table" && Array.isArray(sec.headers) && sec.headers.length > 0) {
      const cols = sec.headers.length;
      const colW = CONTENT_W / cols;
      const rowH = 22;
      ensureSpace(rowH * 2);

      // Header row
      page.drawRectangle({ x: MARGIN, y: y - rowH, width: CONTENT_W, height: rowH, color: accent });
      sec.headers.forEach((h, cIdx) => {
        const txt = wrapTextLines(String(h), fontBold, 9.5, colW - 10)[0] || "";
        page.drawText(txt, { x: MARGIN + cIdx * colW + 6, y: y - 14, size: 9.5, font: fontBold, color: rgb(1, 1, 1) });
      });
      y -= rowH;

      const tRows = Array.isArray(sec.rows) ? sec.rows : [];
      tRows.forEach((rowArr, rIdx) => {
        ensureSpace(rowH);
        if (rIdx % 2 === 1) {
          page.drawRectangle({ x: MARGIN, y: y - rowH, width: CONTENT_W, height: rowH, color: rgb(0.97, 0.98, 0.99) });
        }
        page.drawLine({ start: { x: MARGIN, y: y - rowH }, end: { x: MARGIN + CONTENT_W, y: y - rowH }, thickness: 0.5, color: borderCol });
        for (let cIdx = 0; cIdx < cols; cIdx++) {
          const val = Array.isArray(rowArr) ? String(rowArr[cIdx] ?? "") : "";
          const txt = wrapTextLines(val, fontRegular, 9, colW - 10)[0] || "";
          page.drawText(txt, { x: MARGIN + cIdx * colW + 6, y: y - 14, size: 9, font: fontRegular, color: darkText });
        }
        y -= rowH;
      });
      y -= 12;
    } else if (type === "divider") {
      ensureSpace(16);
      y -= 6;
      page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_W - MARGIN, y }, thickness: 0.75, color: borderCol });
      y -= 12;
    }
  }

  // Page numbers footer
  const pages = pdfDoc.getPages();
  pages.forEach((p, idx) => {
    p.drawText(`Generated by Rohan AI  |  Page ${idx + 1} of ${pages.length}`, {
      x: MARGIN,
      y: 26,
      size: 8.5,
      font: fontRegular,
      color: mutedText,
    });
  });

  const pdfBytes = await pdfDoc.save();
  const buffer = Buffer.from(pdfBytes);
  const finalName = sanitizeFileName(fileName, ".pdf");

  return {
    kind: "pdf",
    fileName: finalName,
    mimeType: "application/pdf",
    base64: buffer.toString("base64"),
    size: buffer.length,
    title,
    meta: `${pages.length} ${pages.length === 1 ? "page" : "pages"} · A4 PDF`,
    previewData: { type: "pdf", title, subtitle, pageCount: pages.length, sections: safeSections },
  };
}

/* ==================== GENERIC FILE (.csv, .json, .svg, .html, .md, .txt, etc.) ==================== */
const MIME_BY_EXT = {
  csv: "text/csv;charset=utf-8",
  tsv: "text/tab-separated-values;charset=utf-8",
  json: "application/json;charset=utf-8",
  svg: "image/svg+xml;charset=utf-8",
  html: "text/html;charset=utf-8",
  md: "text/markdown;charset=utf-8",
  txt: "text/plain;charset=utf-8",
  xml: "application/xml;charset=utf-8",
  yaml: "text/yaml;charset=utf-8",
  sql: "application/sql;charset=utf-8",
};

export function generateGenericFile({ fileName = "output.txt", content = "", title }) {
  const rawName = String(fileName || "output.txt").trim();
  const extMatch = rawName.match(/\.([a-zA-Z0-9]+)$/);
  const ext = (extMatch?.[1] || "txt").toLowerCase();
  const finalName = sanitizeFileName(rawName, `.${ext}`);
  const mimeType = MIME_BY_EXT[ext] || "text/plain;charset=utf-8";
  const text = String(content || "");
  const buffer = Buffer.from(text, "utf-8");

  return {
    kind: "file",
    ext,
    fileName: finalName,
    mimeType,
    base64: buffer.toString("base64"),
    size: buffer.length,
    title: title || finalName,
    meta: `${ext.toUpperCase()} · ${text.split("\n").length} lines`,
    previewData: { type: "file", ext, text: text.slice(0, 60000), title: title || finalName },
  };
}

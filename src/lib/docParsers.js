import ExcelJS from "exceljs";
import mammoth from "mammoth";
import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";

function decodeXmlEntities(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function extractPptxSlideText(xml) {
  const paragraphs = [];
  const pMatches = xml.match(/<a:p\b[^>]*>[\s\S]*?<\/a:p>/g) || [];
  for (const p of pMatches) {
    const tMatches = p.match(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g) || [];
    const line = tMatches
      .map((t) => decodeXmlEntities(t.replace(/<[^>]+>/g, "")))
      .join("");
    if (line.trim()) paragraphs.push(line.trim());
  }
  return paragraphs.join("\n");
}

function cellToString(val) {
  if (val === null || val === undefined) return "";
  if (typeof val === "object") {
    if (val.result !== undefined) return String(val.result);
    if (val.formula) return `=${val.formula}`;
    if (val.text) return String(val.text);
    if (Array.isArray(val.richText)) return val.richText.map((r) => r.text).join("");
    if (val instanceof Date) return val.toISOString().slice(0, 10);
  }
  return String(val);
}

const TEXT_EXTENSIONS = new Set([
  "txt", "md", "markdown", "csv", "tsv", "json", "xml", "yaml", "yml",
  "html", "htm", "css", "scss", "js", "jsx", "ts", "tsx", "mjs", "cjs",
  "py", "java", "c", "cpp", "h", "hpp", "cs", "go", "rs", "rb", "php",
  "sql", "sh", "bash", "ps1", "env", "log", "ini", "toml", "svg",
]);

export function getExtension(name = "") {
  const m = String(name).toLowerCase().match(/\.([a-z0-9]+)$/);
  return m ? m[1] : "";
}

/**
 * Parses an uploaded file buffer into either a native Gemini multimodal part
 * or structured extracted text + metadata.
 */
export async function parseUploadedFile({ name, mimeType, buffer }) {
  const ext = getExtension(name);
  const lowerMime = String(mimeType || "").toLowerCase();

  // Native multimodal: Images, Audio, Video
  if (
    lowerMime.startsWith("image/") && lowerMime !== "image/svg+xml"
  ) {
    return {
      mode: "inline",
      mimeType: lowerMime,
      meta: "Image",
    };
  }

  if (lowerMime.startsWith("audio/") || lowerMime.startsWith("video/")) {
    return {
      mode: "inline",
      mimeType: lowerMime,
      meta: lowerMime.startsWith("audio/") ? "Audio" : "Video",
    };
  }

  // Native multimodal: PDF (also read page count for nice UI badge)
  if (lowerMime === "application/pdf" || ext === "pdf") {
    let pageInfo = "PDF";
    try {
      const pdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
      const count = pdf.getPageCount();
      pageInfo = `${count} ${count === 1 ? "page" : "pages"} · PDF`;
    } catch {}
    return {
      mode: "inline",
      mimeType: "application/pdf",
      meta: pageInfo,
    };
  }

  // Word (.docx)
  if (
    ext === "docx" ||
    lowerMime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    const text = (result.value || "").trim();
    const words = text ? text.split(/\s+/).length : 0;
    return {
      mode: "text",
      extractedText: text.slice(0, 120000),
      meta: `Word · ~${words.toLocaleString()} words`,
    };
  }

  // Excel (.xlsx)
  if (
    ext === "xlsx" ||
    lowerMime === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  ) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);
    const parts = [];
    let totalRows = 0;

    wb.eachSheet((ws) => {
      const rows = [];
      ws.eachRow({ includeEmpty: false }, (row) => {
        const vals = [];
        for (let c = 1; c <= row.cellCount; c++) {
          vals.push(cellToString(row.getCell(c).value).replace(/\r?\n/g, " "));
        }
        rows.push(vals);
      });
      totalRows += rows.length;
      const preview = rows.slice(0, 400);
      const tableText = preview.map((r) => `| ${r.join(" | ")} |`).join("\n");
      parts.push(
        `### Sheet: ${ws.name} (${rows.length} rows)\n${tableText}${
          rows.length > 400 ? `\n... (${rows.length - 400} more rows truncated)` : ""
        }`
      );
    });

    return {
      mode: "text",
      extractedText: parts.join("\n\n").slice(0, 120000),
      meta: `Excel · ${wb.worksheets.length} ${wb.worksheets.length === 1 ? "sheet" : "sheets"} · ${totalRows} rows`,
    };
  }

  // PowerPoint (.pptx)
  if (
    ext === "pptx" ||
    lowerMime === "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  ) {
    const zip = await JSZip.loadAsync(buffer);
    const slideFiles = Object.keys(zip.files)
      .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
      .sort((a, b) => {
        const na = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || "0", 10);
        const nb = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || "0", 10);
        return na - nb;
      });

    const slidesOut = [];
    for (const path of slideFiles) {
      const slideNum = path.match(/slide(\d+)\.xml/i)?.[1] || "?";
      const xml = await zip.files[path].async("string");
      const slideText = extractPptxSlideText(xml);

      const notePath = `ppt/notesSlides/notesSlide${slideNum}.xml`;
      let noteText = "";
      if (zip.files[notePath]) {
        const noteXml = await zip.files[notePath].async("string");
        noteText = extractPptxSlideText(noteXml);
      }

      slidesOut.push(
        `### Slide ${slideNum}\n${slideText || "(No text)"}${
          noteText ? `\n[Speaker Notes]: ${noteText}` : ""
        }`
      );
    }

    return {
      mode: "text",
      extractedText: slidesOut.join("\n\n").slice(0, 120000),
      meta: `PowerPoint · ${slideFiles.length} ${slideFiles.length === 1 ? "slide" : "slides"}`,
    };
  }

  // Text / Code / CSV / JSON / SVG
  if (
    lowerMime.startsWith("text/") ||
    lowerMime === "application/json" ||
    lowerMime === "application/xml" ||
    lowerMime === "image/svg+xml" ||
    TEXT_EXTENSIONS.has(ext)
  ) {
    const text = buffer.toString("utf-8");
    const lines = text.split(/\r?\n/).length;
    return {
      mode: "text",
      extractedText: text.slice(0, 120000),
      meta: `${(ext || "TXT").toUpperCase()} · ${lines.toLocaleString()} lines`,
    };
  }

  // Generic binary fallback: try UTF-8 if mostly printable, otherwise report unsupported
  const sample = buffer.slice(0, 1024).toString("utf-8");
  const nonPrintable = (sample.match(/[\x00-\x08\x0E-\x1F]/g) || []).length;
  if (nonPrintable < 10) {
    const text = buffer.toString("utf-8");
    return {
      mode: "text",
      extractedText: text.slice(0, 120000),
      meta: `${(ext || "FILE").toUpperCase()}`,
    };
  }

  throw new Error(
    `Unsupported binary format (${name}). Supported formats: Images, PDF, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), CSV, JSON, Audio, Video, and Code/Text files.`
  );
}

"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Download, Eye, Maximize2, X, Check, Copy, FileSpreadsheet,
  FileText, Presentation, FileCode, ChevronLeft, ChevronRight, Sparkles,
} from "lucide-react";
import { getFileBlob, triggerArtifactDownload, base64ToBlob, formatBytes } from "@/lib/fileStore";

const KIND_META = {
  excel: { label: "XLSX", color: "#10b981", bg: "rgba(16,185,129,.14)", Icon: FileSpreadsheet, title: "Excel Workbook" },
  word: { label: "DOCX", color: "#3b82f6", bg: "rgba(59,130,246,.14)", Icon: FileText, title: "Word Document" },
  ppt: { label: "PPTX", color: "#f97316", bg: "rgba(249,115,22,.14)", Icon: Presentation, title: "PowerPoint Deck" },
  pdf: { label: "PDF", color: "#ef4444", bg: "rgba(239,68,68,.14)", Icon: FileText, title: "PDF Document" },
  file: { label: "FILE", color: "#7c5cff", bg: "rgba(124,92,255,.14)", Icon: FileCode, title: "Generated File" },
};

function useHydratedBase64(artifact) {
  const [hydrated, setHydrated] = useState("");
  const direct = artifact?.base64 || "";
  useEffect(() => {
    if (direct || !artifact?.fileId) return;
    let cancelled = false;
    getFileBlob(artifact.fileId).then((res) => {
      if (!cancelled && res?.base64) setHydrated(res.base64);
    });
    return () => { cancelled = true; };
  }, [direct, artifact?.fileId]);
  return direct || hydrated;
}

/* ---------- Preview Subviews ---------- */
function ExcelPreview({ previewData }) {
  const sheets = previewData?.sheets || [];
  const [sheetIdx, setSheetIdx] = useState(0);
  const sheet = sheets[sheetIdx] || sheets[0];
  if (!sheet) return <p className="empty-history">No spreadsheet data.</p>;

  return (
    <div className="pv-excel">
      {sheets.length > 1 && (
        <div className="pv-sheet-tabs">
          {sheets.map((s, i) => (
            <button key={s.name + i} className={i === sheetIdx ? "active" : ""} onClick={() => setSheetIdx(i)}>
              {s.name}
            </button>
          ))}
        </div>
      )}
      <div className="pv-table-scroll">
        <table className="pv-table">
          <thead>
            <tr>
              <th className="pv-row-num">#</th>
              {sheet.headers.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sheet.rows.map((row, rIdx) => (
              <tr key={rIdx}>
                <td className="pv-row-num">{rIdx + 1}</td>
                {sheet.headers.map((_, cIdx) => {
                  const val = row[cIdx] ?? "";
                  const isFormula = typeof val === "string" && val.startsWith("=");
                  return (
                    <td key={cIdx} className={isFormula ? "pv-formula" : ""}>
                      {val}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sheet.totalRows > sheet.rows.length && (
        <p className="hint">Showing first {sheet.rows.length} of {sheet.totalRows} rows. Download the .xlsx file for the full workbook.</p>
      )}
    </div>
  );
}

function DocumentSectionsPreview({ title, subtitle, sections = [] }) {
  return (
    <div className="pv-doc-paper">
      <div className="pv-doc-header">
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {sections.map((sec, idx) => {
        if (!sec) return null;
        if (sec.type === "heading") {
          const Tag = sec.level === 1 ? "h3" : sec.level === 3 ? "h5" : "h4";
          return <Tag key={idx} className="pv-doc-h">{sec.text}</Tag>;
        }
        if (sec.type === "paragraph") {
          return <p key={idx} className="pv-doc-p">{sec.text}</p>;
        }
        if (sec.type === "bullets") {
          return (
            <ul key={idx} className="pv-doc-list">
              {(sec.items || []).map((it, i) => <li key={i}>{it}</li>)}
            </ul>
          );
        }
        if (sec.type === "numbered") {
          return (
            <ol key={idx} className="pv-doc-list">
              {(sec.items || []).map((it, i) => <li key={i}>{it}</li>)}
            </ol>
          );
        }
        if (sec.type === "callout") {
          return (
            <div key={idx} className="pv-doc-callout">
              {sec.title && <strong>{sec.title}</strong>}
              <p>{sec.text}</p>
            </div>
          );
        }
        if (sec.type === "table" && Array.isArray(sec.headers)) {
          return (
            <div key={idx} className="pv-table-scroll" style={{ margin: "12px 0" }}>
              <table className="pv-table">
                <thead>
                  <tr>{sec.headers.map((h, i) => <th key={i}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {(sec.rows || []).map((r, rIdx) => (
                    <tr key={rIdx}>
                      {sec.headers.map((_, cIdx) => <td key={cIdx}>{r?.[cIdx] ?? ""}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (sec.type === "divider") return <hr key={idx} className="pv-doc-hr" />;
        return null;
      })}
    </div>
  );
}

function PptPreview({ previewData }) {
  const slides = previewData?.slides || [];
  const pal = previewData?.palette || { bg: "0F1021", card: "1B1D36", accent: "7C5CFF", accent2: "C026D3", text: "F8FAFC", muted: "A5B4FC", lightBg: "F8F7FF", lightText: "1E1B4B" };
  const [idx, setIdx] = useState(0);
  const slide = slides[idx] || slides[0];

  if (!slide) return <p className="empty-history">No slides available.</p>;

  const layout = slide.layout || (idx === 0 ? "title" : "bullets");
  const isDark = layout === "title" || layout === "quote" || previewData?.theme === "slate";

  return (
    <div className="pv-ppt">
      <div
        className="pv-slide-stage"
        style={{
          background: isDark ? `#${pal.bg}` : "#ffffff",
          color: isDark ? `#${pal.text}` : `#${pal.lightText}`,
          borderTop: `5px solid #${pal.accent}`,
        }}
      >
        {layout === "title" ? (
          <div className="pv-slide-title-layout">
            <span className="pv-slide-bar" style={{ background: `#${pal.accent2}` }} />
            <h1>{slide.title}</h1>
            {slide.subtitle && <p style={{ color: `#${pal.muted}` }}>{slide.subtitle}</p>}
            {Array.isArray(slide.bullets) && slide.bullets.length > 0 && (
              <ul>
                {slide.bullets.map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            )}
          </div>
        ) : layout === "quote" ? (
          <div className="pv-slide-quote-layout">
            <blockquote>“{slide.quote || slide.title}”</blockquote>
            {slide.subtitle && <cite style={{ color: `#${pal.muted}` }}>— {slide.subtitle}</cite>}
          </div>
        ) : (
          <div className="pv-slide-content-layout">
            <div className="pv-slide-head">
              <h3>{slide.title}</h3>
              <span className="pv-slide-bar" style={{ background: `#${pal.accent2}` }} />
              {slide.subtitle && <p style={{ color: isDark ? `#${pal.muted}` : "#64748b" }}>{slide.subtitle}</p>}
            </div>

            {layout === "two_column" ? (
              <div className="pv-slide-cols">
                {[slide.leftColumn, slide.rightColumn].filter(Boolean).map((col, cI) => (
                  <div
                    key={cI}
                    className="pv-slide-card"
                    style={{
                      background: isDark ? `#${pal.card}` : `#${pal.lightBg}`,
                      borderColor: `#${pal.accent}44`,
                    }}
                  >
                    <h4 style={{ color: `#${pal.accent}` }}>{col.title}</h4>
                    <ul>{(col.items || []).map((it, j) => <li key={j}>{it}</li>)}</ul>
                  </div>
                ))}
              </div>
            ) : layout === "cards" && Array.isArray(slide.cards) ? (
              <div className="pv-slide-cards">
                {slide.cards.slice(0, 4).map((c, cI) => (
                  <div
                    key={cI}
                    className="pv-slide-card"
                    style={{
                      background: isDark ? `#${pal.card}` : `#${pal.lightBg}`,
                      borderColor: `#${pal.accent}44`,
                    }}
                  >
                    {(c.metric || c.value) && <div className="pv-metric" style={{ color: `#${pal.accent}` }}>{c.metric || c.value}</div>}
                    <h4>{c.title}</h4>
                    <p>{c.text || c.description}</p>
                  </div>
                ))}
              </div>
            ) : layout === "table" && slide.table ? (
              <div className="pv-table-scroll">
                <table className="pv-table">
                  <thead>
                    <tr>{(slide.table.headers || []).map((h, i) => <th key={i} style={{ background: `#${pal.accent}`, color: "#fff" }}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {(slide.table.rows || []).map((r, rI) => (
                      <tr key={rI}>{(r || []).map((c, cI) => <td key={cI} style={{ color: "#1e293b" }}>{c}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div
                className="pv-slide-card"
                style={{ background: isDark ? `#${pal.card}` : `#${pal.lightBg}`, borderColor: "transparent" }}
              >
                <ul>{(slide.bullets || []).map((b, i) => <li key={i}>{b}</li>)}</ul>
              </div>
            )}
          </div>
        )}
        <span className="pv-slide-num">Slide {idx + 1} / {slides.length}</span>
      </div>

      <div className="pv-ppt-controls">
        <button className="btn" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}>
          <ChevronLeft size={16} /> Prev
        </button>
        <div className="pv-ppt-dots">
          {slides.map((_, i) => (
            <button key={i} className={i === idx ? "active" : ""} onClick={() => setIdx(i)} title={`Slide ${i + 1}`} />
          ))}
        </div>
        <button className="btn" onClick={() => setIdx((i) => Math.min(slides.length - 1, i + 1))} disabled={idx === slides.length - 1}>
          Next <ChevronRight size={16} />
        </button>
      </div>

      {slide.notes && (
        <div className="pv-speaker-notes">
          <span>Speaker notes</span>
          <p>{slide.notes}</p>
        </div>
      )}
    </div>
  );
}

function PdfPreview({ base64, previewData }) {
  const blobUrl = useMemo(() => {
    if (!base64) return "";
    const blob = base64ToBlob(base64, "application/pdf");
    return URL.createObjectURL(blob);
  }, [base64]);

  useEffect(() => {
    if (!blobUrl) return;
    return () => URL.revokeObjectURL(blobUrl);
  }, [blobUrl]);

  if (blobUrl) {
    return (
      <div className="pv-pdf-wrap">
        <iframe src={blobUrl} className="pv-pdf-frame" title={previewData?.title || "PDF Preview"} />
      </div>
    );
  }
  return <DocumentSectionsPreview {...previewData} />;
}

function GenericFilePreview({ previewData }) {
  const ext = previewData?.ext || "txt";
  const text = previewData?.text || "";
  const [mode, setMode] = useState(ext === "svg" || ext === "html" ? "render" : "source");

  return (
    <div className="pv-generic">
      {(ext === "svg" || ext === "html") && (
        <div className="segmented" style={{ marginBottom: 12 }}>
          <button className={mode === "render" ? "active" : ""} onClick={() => setMode("render")}>Preview</button>
          <button className={mode === "source" ? "active" : ""} onClick={() => setMode("source")}>Source</button>
        </div>
      )}
      {mode === "render" && ext === "svg" ? (
        <div className="pv-svg-box" dangerouslySetInnerHTML={{ __html: text }} />
      ) : mode === "render" && ext === "html" ? (
        <iframe className="run-frame html" sandbox="allow-scripts" srcDoc={text} title="HTML Preview" style={{ borderRadius: 14, border: "1px solid var(--border)" }} />
      ) : (
        <pre className="pv-code-pre">{text}</pre>
      )}
    </div>
  );
}

/* ---------- Main ArtifactCard ---------- */
export default function ArtifactCard({ artifact }) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const base64 = useHydratedBase64(artifact);

  useEffect(() => {
    if (!previewOpen) return;
    const onKey = (e) => e.key === "Escape" && setPreviewOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [previewOpen]);

  async function handleDownload() {
    const ok = await triggerArtifactDownload({ ...artifact, base64: base64 || artifact.base64 });
    if (ok) {
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 1800);
    }
  }

  async function copyPrompt() {
    if (!artifact?.prompt) return;
    try {
      await navigator.clipboard.writeText(artifact.prompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1600);
    } catch {}
  }

  if (artifact?.kind === "image") {
    const src = base64 ? `data:${artifact.mimeType || "image/png"};base64,${base64}` : "";
    return (
      <>
        <div className="artifact-image-card">
          <div className="artifact-image-frame">
            {src ? (
              <img src={src} alt={artifact.prompt || artifact.fileName} onClick={() => setPreviewOpen(true)} />
            ) : (
              <div className="artifact-image-placeholder">Loading image…</div>
            )}
            <div className="artifact-image-overlay">
              <button onClick={() => setPreviewOpen(true)} title="Full view">
                <Maximize2 size={15} />
              </button>
              <button onClick={handleDownload} title="Download image">
                {downloaded ? <Check size={15} /> : <Download size={15} />}
              </button>
            </div>
          </div>

          <div className="artifact-image-foot">
            <div className="artifact-image-meta">
              <span className="ai-badge"><Sparkles size={12} /> Generated Image</span>
              {artifact.aspectRatio && <span className="ratio-pill">{artifact.aspectRatio}</span>}
              {artifact.prompt && <p title={artifact.prompt}>{artifact.prompt}</p>}
            </div>
            <div className="artifact-image-btns">
              {artifact.prompt && (
                <button className="btn-mini" onClick={copyPrompt} title="Copy prompt">
                  {copiedPrompt ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedPrompt ? "Copied" : "Prompt"}</span>
                </button>
              )}
              <button className="btn-mini primary" onClick={handleDownload}>
                {downloaded ? <Check size={13} /> : <Download size={13} />}
                <span>{downloaded ? "Saved" : "Download"}</span>
              </button>
            </div>
          </div>
        </div>

        {previewOpen && src && (
          <div className="editor-overlay" onClick={() => setPreviewOpen(false)}>
            <div className="lightbox-box" onClick={(e) => e.stopPropagation()}>
              <div className="lightbox-head">
                <span>{artifact.fileName}</span>
                <div className="lightbox-actions">
                  <button className="btn-mini primary" onClick={handleDownload}>
                    <Download size={14} /> Download
                  </button>
                  <button className="icon-button" onClick={() => setPreviewOpen(false)}>
                    <X size={18} />
                  </button>
                </div>
              </div>
              <img src={src} alt={artifact.prompt || artifact.fileName} className="lightbox-img" />
              {artifact.prompt && <p className="lightbox-prompt">{artifact.prompt}</p>}
            </div>
          </div>
        )}
      </>
    );
  }

  const meta = KIND_META[artifact?.kind] || KIND_META.file;
  const Icon = meta.Icon;
  const badgeLabel = artifact?.ext ? artifact.ext.toUpperCase() : meta.label;

  return (
    <>
      <div className="artifact-doc-card">
        <div className="artifact-doc-icon" style={{ color: meta.color, background: meta.bg }}>
          <Icon size={22} />
          <span style={{ background: meta.color }}>{badgeLabel}</span>
        </div>

        <div className="artifact-doc-info">
          <div className="artifact-doc-title">{artifact.title || artifact.fileName}</div>
          <div className="artifact-doc-sub">
            <span>{artifact.fileName}</span>
            {artifact.meta && <><i>·</i><span>{artifact.meta}</span></>}
            {artifact.size > 0 && <><i>·</i><span>{formatBytes(artifact.size)}</span></>}
          </div>
        </div>

        <div className="artifact-doc-actions">
          {artifact.previewData && (
            <button className="btn-doc" onClick={() => setPreviewOpen(true)} title="Preview document">
              <Eye size={15} />
              <span>Preview</span>
            </button>
          )}
          <button className="btn-doc primary" onClick={handleDownload} title="Download file">
            {downloaded ? <Check size={15} /> : <Download size={15} />}
            <span>{downloaded ? "Saved" : "Download"}</span>
          </button>
        </div>
      </div>

      {previewOpen && (
        <div className="modal-overlay" onMouseDown={() => setPreviewOpen(false)}>
          <div className="modal xl" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="modal-icon" style={{ color: meta.color, background: meta.bg }}>
                <Icon size={20} />
              </div>
              <div className="modal-titles">
                <h2>{artifact.title || artifact.fileName}</h2>
                <p>{artifact.fileName}{artifact.meta ? ` · ${artifact.meta}` : ""}</p>
              </div>
              <button className="btn-doc primary" onClick={handleDownload} style={{ marginRight: 8 }}>
                {downloaded ? <Check size={15} /> : <Download size={15} />}
                <span>{downloaded ? "Saved" : "Download"}</span>
              </button>
              <button className="icon-button modal-close" onClick={() => setPreviewOpen(false)} title="Close">
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              {artifact.kind === "excel" && <ExcelPreview previewData={artifact.previewData} />}
              {artifact.kind === "word" && <DocumentSectionsPreview {...artifact.previewData} />}
              {artifact.kind === "ppt" && <PptPreview previewData={artifact.previewData} />}
              {artifact.kind === "pdf" && <PdfPreview base64={base64} previewData={artifact.previewData} />}
              {artifact.kind === "file" && <GenericFilePreview previewData={artifact.previewData} />}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

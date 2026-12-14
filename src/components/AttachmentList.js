"use client";

import { useState, useEffect } from "react";
import {
  X, FileText, FileSpreadsheet, Presentation, FileCode,
  FileAudio, FileVideo, Image as ImageIcon, File,
} from "lucide-react";
import { getFileBlob, formatBytes } from "@/lib/fileStore";

function pickFileStyle(name = "", mimeType = "") {
  const lower = name.toLowerCase();
  const mime = mimeType.toLowerCase();
  if (mime.startsWith("image/")) return { Icon: ImageIcon, color: "#8b5cf6", label: "IMG" };
  if (lower.endsWith(".xlsx") || lower.endsWith(".xls") || lower.endsWith(".csv")) {
    return { Icon: FileSpreadsheet, color: "#10b981", label: lower.endsWith(".csv") ? "CSV" : "XLSX" };
  }
  if (lower.endsWith(".docx") || lower.endsWith(".doc")) {
    return { Icon: FileText, color: "#3b82f6", label: "DOCX" };
  }
  if (lower.endsWith(".pptx") || lower.endsWith(".ppt")) {
    return { Icon: Presentation, color: "#f97316", label: "PPTX" };
  }
  if (lower.endsWith(".pdf") || mime === "application/pdf") {
    return { Icon: FileText, color: "#ef4444", label: "PDF" };
  }
  if (mime.startsWith("audio/")) return { Icon: FileAudio, color: "#ec4899", label: "AUDIO" };
  if (mime.startsWith("video/")) return { Icon: FileVideo, color: "#06b6d4", label: "VIDEO" };
  if (/\.(js|jsx|ts|tsx|py|html|css|json|sql|md|xml|yaml|yml|sh|java|cpp|c|go|rs)$/i.test(lower)) {
    return { Icon: FileCode, color: "#6366f1", label: "CODE" };
  }
  return { Icon: File, color: "#64748b", label: "FILE" };
}

function ImageThumb({ att, onRemove, onClick }) {
  const [hydrated, setHydrated] = useState("");
  const data = att.data || hydrated;

  useEffect(() => {
    if (att.data || !att.fileId) return;
    let cancelled = false;
    getFileBlob(att.fileId).then((res) => {
      if (!cancelled && res?.base64) setHydrated(res.base64);
    });
    return () => { cancelled = true; };
  }, [att.data, att.fileId]);

  const src = data ? `data:${att.mimeType || "image/png"};base64,${data}` : "";

  return (
    <div className="att-img-chip">
      {src ? (
        <img src={src} alt={att.name} onClick={() => onClick?.(src, att.name)} />
      ) : (
        <div className="att-img-fallback"><ImageIcon size={18} /></div>
      )}
      {onRemove && (
        <button type="button" className="att-remove" onClick={onRemove} title="Remove attachment">
          <X size={12} />
        </button>
      )}
    </div>
  );
}

export default function AttachmentList({ attachments = [], editable = false, onRemove, variant = "composer" }) {
  const [lightbox, setLightbox] = useState(null);

  if (!attachments || attachments.length === 0) return null;

  return (
    <>
      <div className={`att-list ${variant}`}>
        {attachments.map((att, idx) => {
          const isImage = att.mimeType?.startsWith("image/") && att.mimeType !== "image/svg+xml";
          if (isImage) {
            return (
              <ImageThumb
                key={att.id || att.name + idx}
                att={att}
                onRemove={editable ? () => onRemove?.(att.id) : null}
                onClick={(src, name) => setLightbox({ src, name })}
              />
            );
          }

          const { Icon, color, label } = pickFileStyle(att.name, att.mimeType);
          return (
            <div key={att.id || att.name + idx} className="att-file-chip">
              <span className="att-file-badge" style={{ color, background: `${color}20` }}>
                <Icon size={15} />
              </span>
              <div className="att-file-text">
                <strong title={att.name}>{att.name}</strong>
                <span>{att.meta || label}{att.size ? ` · ${formatBytes(att.size)}` : ""}</span>
              </div>
              {editable && (
                <button type="button" className="att-file-x" onClick={() => onRemove?.(att.id)} title="Remove">
                  <X size={13} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {lightbox && (
        <div className="editor-overlay" onClick={() => setLightbox(null)}>
          <div className="lightbox-box" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <span>{lightbox.name}</span>
              <button className="icon-button" onClick={() => setLightbox(null)}>
                <X size={18} />
              </button>
            </div>
            <img src={lightbox.src} alt={lightbox.name} className="lightbox-img" />
          </div>
        </div>
      )}
    </>
  );
}

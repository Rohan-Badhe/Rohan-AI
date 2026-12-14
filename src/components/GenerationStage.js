"use client";

import { useState, useEffect } from "react";
import {
  Sparkles, FileSpreadsheet, FileText, Presentation, FileCode, Wand2,
} from "lucide-react";

const STAGES_BY_KIND = {
  image: [
    "Interpreting your visual prompt…",
    "Composing lighting & framing…",
    "Rendering textures & fine details…",
    "Polishing colors & highlights…",
  ],
  excel: [
    "Designing sheet structure…",
    "Populating rows & formulas…",
    "Styling headers & column widths…",
    "Packaging .xlsx workbook…",
  ],
  word: [
    "Outlining document sections…",
    "Writing formatted paragraphs & tables…",
    "Applying typography & callouts…",
    "Packaging .docx document…",
  ],
  ppt: [
    "Structuring slide narrative…",
    "Designing 16:9 visual layouts…",
    "Adding cards, charts & speaker notes…",
    "Packaging .pptx deck…",
  ],
  pdf: [
    "Organizing page hierarchy…",
    "Typesetting tables & callouts…",
    "Paginating & adding footers…",
    "Rendering A4 PDF…",
  ],
  file: [
    "Preparing structured content…",
    "Validating syntax & formatting…",
    "Packaging downloadable file…",
  ],
};

const DOC_STYLE = {
  excel: { badge: "XLSX", color: "#10b981", Icon: FileSpreadsheet, title: "Excel Workbook" },
  word: { badge: "DOCX", color: "#3b82f6", Icon: FileText, title: "Word Document" },
  ppt: { badge: "PPTX", color: "#f97316", Icon: Presentation, title: "PowerPoint Deck" },
  pdf: { badge: "PDF", color: "#ef4444", Icon: FileText, title: "PDF Document" },
  file: { badge: "FILE", color: "#7c5cff", Icon: FileCode, title: "File Generator" },
};

function aspectToCss(ratio = "1:1") {
  const map = {
    "16:9": "16 / 9",
    "9:16": "9 / 16",
    "4:3": "4 / 3",
    "3:4": "3 / 4",
    "3:2": "3 / 2",
    "2:3": "2 / 3",
    "1:1": "1 / 1",
  };
  return map[ratio] || "1 / 1";
}

export default function GenerationStage({ task }) {
  const [step, setStep] = useState(0);
  const kind = task?.kind || "file";
  const steps = STAGES_BY_KIND[kind] || STAGES_BY_KIND.file;

  useEffect(() => {
    const id = setInterval(() => {
      setStep((s) => (s + 1) % steps.length);
    }, 1800);
    return () => clearInterval(id);
  }, [steps.length]);

  if (!task) return null;

  if (kind === "image") {
    return (
      <div className="gen-image-stage">
        <div
          className="gen-image-canvas"
          style={{ aspectRatio: aspectToCss(task.aspectRatio) }}
        >
          <div className="gen-aurora" aria-hidden="true">
            <i /><i /><i />
          </div>
          <div className="gen-prism-sweep" aria-hidden="true" />
          <div className="gen-grid-sheen" aria-hidden="true" />
          <div className="gen-particles" aria-hidden="true">
            <span /><span /><span /><span /><span /><span />
          </div>

          <div className="gen-image-center">
            <div className="gen-orb-core">
              <span className="gen-orb-ring" />
              <span className="gen-orb-ring r2" />
              <Wand2 size={24} />
            </div>
            <strong>{task.label || "Painting your image…"}</strong>
            <span className="gen-step-text" key={step}>{steps[step]}</span>
          </div>

          <div className="gen-image-bar">
            <span className="gen-pill-live">
              <Sparkles size={12} className="spin-slow" />
              AI Studio · {task.aspectRatio || "1:1"}
            </span>
            {task.detail && <p title={task.detail}>{task.detail}</p>}
          </div>
        </div>
      </div>
    );
  }

  const meta = DOC_STYLE[kind] || DOC_STYLE.file;
  const Icon = meta.Icon;

  return (
    <div className="gen-doc-stage" style={{ "--doc-c": meta.color }}>
      <div className="gen-doc-sheen" aria-hidden="true" />

      <div className="gen-doc-top">
        <div className="gen-doc-icon">
          <Icon size={22} />
          <span>{meta.badge}</span>
        </div>

        <div className="gen-doc-head">
          <div className="gen-doc-title-row">
            <strong>{task.label || `Creating ${meta.title}…`}</strong>
            <span className="gen-live-badge">
              <Sparkles size={11} className="spin-slow" />
              Live
            </span>
          </div>
          {task.detail && <div className="gen-doc-detail">{task.detail}</div>}
        </div>
      </div>

      {/* Format-specific live visual skeleton */}
      {kind === "excel" ? (
        <div className="gen-skel-excel" aria-hidden="true">
          <div className="gen-fx-bar"><span>fx</span><i /></div>
          <div className="gen-cells">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} style={{ animationDelay: `${(i % 4) * 140 + Math.floor(i / 4) * 120}ms` }} />
            ))}
          </div>
        </div>
      ) : kind === "ppt" ? (
        <div className="gen-skel-ppt" aria-hidden="true">
          <div className="gen-slide-mini s1"><i /><b /><em /></div>
          <div className="gen-slide-mini s2"><i /><b /><em /></div>
          <div className="gen-slide-mini s3"><i /><b /><em /></div>
        </div>
      ) : (
        <div className="gen-skel-page" aria-hidden="true">
          <span className="l-title" />
          <span className="l-line" />
          <span className="l-line short" />
          <span className="l-line" />
          <div className="gen-scan-line" />
        </div>
      )}

      <div className="gen-doc-foot">
        <div className="gen-progress-track">
          <div className="gen-progress-bar" />
        </div>
        <span className="gen-step-text" key={step}>{steps[step]}</span>
      </div>
    </div>
  );
}

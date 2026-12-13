"use client";

import { useState, useMemo, useEffect } from "react";
import hljs from "highlight.js/lib/common";
import { Copy, Check, Download, Maximize2, X, Play, Code } from "lucide-react";

const EXT = {
  javascript: "js", js: "js", jsx: "jsx", typescript: "ts", ts: "ts", tsx: "tsx",
  python: "py", py: "py", html: "html", xml: "xml", css: "css", json: "json",
  bash: "sh", sh: "sh", shell: "sh", java: "java", c: "c", cpp: "cpp", csharp: "cs",
  go: "go", rust: "rs", php: "php", ruby: "rb", sql: "sql", yaml: "yml", markdown: "md",
  kotlin: "kt", swift: "swift",
};

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function EditorBody({ html, lineCount }) {
  return (
    <div className="editor-body">
      <div className="editor-gutter" aria-hidden="true">
        {Array.from({ length: lineCount }, (_, i) => (
          <span key={i}>{i + 1}</span>
        ))}
      </div>
      <pre className="editor-code">
        <code className="hljs" dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
    </div>
  );
}

export default function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [view, setView] = useState("code");
  const [runKey, setRunKey] = useState(0);

  const lang = (language || "").toLowerCase();
  const isHtml = lang === "html";
  const isJs = lang === "javascript" || lang === "js";
  const canRun = isHtml || isJs;

  const html = useMemo(() => {
    try {
      if (lang && hljs.getLanguage(lang)) {
        return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
      }
    } catch {}
    return escapeHtml(code);
  }, [code, lang]);

  const srcDoc = useMemo(() => {
    if (view !== "run") return "";
    if (isHtml) return code;
    const safe = JSON.stringify(code).replace(/</g, "\\u003c");
    return `<!doctype html><body style="margin:0;padding:14px;background:#0e1220;color:#d6dbee;font:13px/1.7 ui-monospace,Consolas,monospace"><div style="color:#6b7499;margin-bottom:8px">▶ Output</div><pre id="o" style="margin:0;white-space:pre-wrap"></pre><script>
const o=document.getElementById('o');
const f=a=>a.map(x=>{try{return typeof x==='object'?JSON.stringify(x,null,2):String(x)}catch(e){return String(x)}}).join(' ');
console.log=console.info=(...a)=>{o.textContent+=f(a)+'\\n'};
console.error=(...a)=>{o.textContent+='Error: '+f(a)+'\\n'};
window.onerror=m=>{o.textContent+='Error: '+m+'\\n'};
try{(0,eval)(${safe})}catch(e){o.textContent+='Error: '+e.message+'\\n'}
</script></body>`;
  }, [view, runKey, code, isHtml]);

  const lineCount = code.split("\n").length;
  const ext = EXT[lang] || "txt";
  const fileName = `code.${ext}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function download() {
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  function toggleRun() {
    if (view === "run") setView("code");
    else {
      setView("run");
      setRunKey((k) => k + 1);
    }
  }

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e) => e.key === "Escape" && setExpanded(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [expanded]);

  const body = view === "run" ? (
    <iframe
      key={runKey}
      className={`run-frame ${isHtml ? "html" : "js"}`}
      sandbox="allow-scripts"
      srcDoc={srcDoc}
      title="Live preview"
    />
  ) : (
    <EditorBody html={html} lineCount={lineCount} />
  );

  const header = (isModal) => (
    <div className="editor-header">
      <div className="window-dots">
        <i className="dot red" />
        <i className="dot yellow" />
        <i className="dot green" />
      </div>
      <div className="editor-file-name">
        <span className="lang-badge">{lang || "text"}</span>
        <span>{fileName}</span>
      </div>
      <div className="editor-actions">
        {canRun && (
          <button onClick={toggleRun} className={view === "run" ? "active" : "run-btn"} title={isHtml ? "Live preview" : "Run code"}>
            {view === "run" ? <Code size={14} /> : <Play size={14} />}
            <span>{view === "run" ? "Code" : isHtml ? "Preview" : "Run"}</span>
          </button>
        )}
        <button onClick={copy} title="Copy code" className={copied ? "ok" : ""}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span className="hide-sm">{copied ? "Copied" : "Copy"}</span>
        </button>
        <button onClick={download} title="Download file">
          <Download size={14} />
        </button>
        {isModal ? (
          <button onClick={() => setExpanded(false)} title="Close">
            <X size={14} />
          </button>
        ) : (
          <button onClick={() => setExpanded(true)} title="Open in full editor">
            <Maximize2 size={14} />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <div className="code-window">
        {header(false)}
        {body}
      </div>

      {expanded && (
        <div className="editor-overlay" onClick={() => setExpanded(false)}>
          <div className="code-window big" onClick={(e) => e.stopPropagation()}>
            {header(true)}
            {body}
            <div className="editor-status">
              <span>{lang || "plain text"}</span>
              <span>{lineCount} lines</span>
              <span>UTF-8</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
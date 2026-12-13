"use client";

import { useState, useEffect, useRef } from "react";
import { Search, CornerDownLeft } from "lucide-react";

export default function CommandPalette({ open, onClose, commands }) {
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQ("");
      setIdx(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const list = commands.filter((c) => c.label.toLowerCase().includes(q.toLowerCase()));

  useEffect(() => { setIdx(0); }, [q]);

  useEffect(() => {
    listRef.current?.querySelector(".cmd-item.active")?.scrollIntoView({ block: "nearest" });
  }, [idx]);

  if (!open) return null;

  function run(c) {
    onClose();
    setTimeout(c.run, 0);
  }

  function onKey(e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(i + 1, list.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); if (list[idx]) run(list[idx]); }
    else if (e.key === "Escape") onClose();
  }

  let last = null;

  return (
    <div className="modal-overlay palette-overlay" onMouseDown={onClose}>
      <div className="palette" onMouseDown={(e) => e.stopPropagation()}>
        <div className="palette-input">
          <Search size={18} />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Type a command, chat, font, persona…"
          />
          <kbd>Esc</kbd>
        </div>

        <div className="palette-list" ref={listRef}>
          {list.length === 0 && <p className="empty-history" style={{ padding: 18 }}>No results found.</p>}
          {list.map((c, i) => {
            const head = c.group !== last;
            last = c.group;
            return (
              <div key={c.id}>
                {head && <p className="cmd-group">{c.group}</p>}
                <button
                  className={`cmd-item ${i === idx ? "active" : ""}`}
                  onMouseMove={() => setIdx(i)}
                  onClick={() => run(c)}
                >
                  <span className="cmd-icon">{c.icon}</span>
                  <span className="cmd-label">{c.label}</span>
                  {c.hint && <kbd>{c.hint}</kbd>}
                  {i === idx && <CornerDownLeft size={14} />}
                </button>
              </div>
            );
          })}
        </div>

        <div className="palette-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
          <span><kbd>↵</kbd> select</span>
          <span><kbd>Esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
}
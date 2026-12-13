"use client";

import { useState, useEffect } from "react";
import { Settings, Check, Trash2, Volume2 } from "lucide-react";
import Modal from "./Modal";
import { FONTS, CODE_FONTS, ACCENTS, PERSONAS } from "@/lib/options";
import { speak, getVoices } from "@/lib/speech";

const THEMES = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "system", label: "System" },
];
const SIZES = [
  { id: "sm", label: "Small" },
  { id: "md", label: "Medium" },
  { id: "lg", label: "Large" },
];
const SPEED_LIST = [
  { id: "slow", label: "Slow" },
  { id: "normal", label: "Normal" },
  { id: "fast", label: "Fast" },
  { id: "instant", label: "Instant" },
];
const TABS = ["Appearance", "Typography", "Assistant", "Voice"];

export default function SettingsModal({ open, onClose, prefs, setPref, chatCount, onClearAll }) {
  const [tab, setTab] = useState("Appearance");
  const [voices, setVoices] = useState([]);
  const ff = (v) => `var(${v}), system-ui, sans-serif`;

  useEffect(() => {
    if (open) getVoices().then(setVoices);
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Settings"
      subtitle="Make Rohan AI look and behave the way you like."
      icon={<Settings size={20} />}
    >
      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === "Appearance" && (
        <div className="tab-pane">
          <section className="set-section">
            <h3>Theme</h3>
            <div className="theme-grid">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  className={`theme-card ${prefs.theme === t.id ? "active" : ""}`}
                  onClick={() => setPref("theme", t.id)}
                >
                  <div className={`theme-preview ${t.id}`}>
                    <i /><b /><b /><b />
                  </div>
                  <span>{t.label}</span>
                  {prefs.theme === t.id && <em className="theme-check"><Check size={12} /></em>}
                </button>
              ))}
            </div>
          </section>

          <section className="set-section">
            <h3>Accent color</h3>
            <div className="accent-row">
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  className={`accent-swatch ${prefs.accent === a.id ? "active" : ""}`}
                  onClick={() => setPref("accent", a.id)}
                  title={a.label}
                  style={{ background: a.bg }}
                >
                  {prefs.accent === a.id && <Check size={16} />}
                </button>
              ))}
            </div>
          </section>

          <section className="set-section">
            <h3>Text size</h3>
            <div className="segmented">
              {SIZES.map((s) => (
                <button key={s.id} className={prefs.size === s.id ? "active" : ""} onClick={() => setPref("size", s.id)}>
                  {s.label}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === "Typography" && (
        <div className="tab-pane">
          <div className="font-preview">
            <span className="fp-label">Live preview</span>
            <p className="fp-big">The quick brown fox jumps over the lazy dog</p>
            <p className="fp-small">Rohan AI writes, codes and explains — 0123456789</p>
          </div>

          <section className="set-section">
            <h3>Interface font</h3>
            <div className="font-grid">
              {FONTS.map((f) => (
                <button
                  key={f.id}
                  className={`font-card ${prefs.font === f.id ? "active" : ""}`}
                  onClick={() => setPref("font", f.id)}
                >
                  <span className="font-aa" style={{ fontFamily: ff(f.v) }}>Aa</span>
                  <span className="font-name" style={{ fontFamily: ff(f.v) }}>{f.name}</span>
                  <span className="font-desc">{f.desc}</span>
                  {prefs.font === f.id && <em className="theme-check"><Check size={12} /></em>}
                </button>
              ))}
            </div>
          </section>

          <section className="set-section">
            <h3>Code font</h3>
            <div className="chips">
              {CODE_FONTS.map((f) => (
                <button
                  key={f.id}
                  className={prefs.codeFont === f.id ? "active" : ""}
                  onClick={() => setPref("codeFont", f.id)}
                  style={{ fontFamily: ff(f.v) }}
                >
                  {f.name}
                </button>
              ))}
            </div>
            <pre className="code-sample">
              <span className="k">const</span> <span className="f">greet</span> = (name) =&gt; {"{"}{"\n"}
              {"  "}<span className="k">return</span> <span className="s">`Hello, ${"${name}"}!`</span>;{"\n"}
              {"}"};{"\n"}
              <span className="c">// =&gt; != === &lt;= ... fi</span>
            </pre>
          </section>
        </div>
      )}

      {tab === "Assistant" && (
        <div className="tab-pane">
          <section className="set-section">
            <h3>Persona</h3>
            <div className="persona-grid">
              {PERSONAS.map((p) => (
                <button
                  key={p.id}
                  className={`persona-card ${prefs.persona === p.id ? "active" : ""}`}
                  onClick={() => setPref("persona", p.id)}
                >
                  <span className="p-icon">{p.icon}</span>
                  <span className="p-text"><b>{p.name}</b><em>{p.desc}</em></span>
                  {prefs.persona === p.id && <Check size={15} className="p-check" />}
                </button>
              ))}
            </div>
          </section>

          <section className="set-section">
            <h3>Custom instructions</h3>
            <textarea
              className="custom-box"
              value={prefs.custom}
              maxLength={800}
              onChange={(e) => setPref("custom", e.target.value)}
              placeholder="e.g. Always reply in simple English. I am a beginner in React. Keep answers short."
            />
            <p className="hint">{prefs.custom.length}/800 · Sent with every message.</p>
          </section>

          <section className="set-section">
            <h3>Typing speed</h3>
            <div className="segmented">
              {SPEED_LIST.map((s) => (
                <button key={s.id} className={prefs.speed === s.id ? "active" : ""} onClick={() => setPref("speed", s.id)}>
                  {s.label}
                </button>
              ))}
            </div>
          </section>

          <section className="set-section danger-zone">
            <div>
              <h3>Chat history</h3>
              <p>{chatCount} saved {chatCount === 1 ? "chat" : "chats"} in this browser.</p>
            </div>
            <button className="btn danger" onClick={onClearAll} disabled={!chatCount}>
              <Trash2 size={15} />
              Clear all
            </button>
          </section>
        </div>
      )}

      {tab === "Voice" && (
        <div className="tab-pane">
          <section className="set-section">
            <div className="switch-row">
              <div>
                <h3>Auto-speak replies</h3>
                <p className="hint" style={{ margin: 0 }}>Rohan reads every answer out loud when it finishes.</p>
              </div>
              <button
                className={`switch ${prefs.autoSpeak ? "on" : ""}`}
                onClick={() => setPref("autoSpeak", !prefs.autoSpeak)}
                role="switch"
                aria-checked={prefs.autoSpeak}
              >
                <i />
              </button>
            </div>
          </section>

          <section className="set-section">
            <h3>Voice</h3>
            <select
              className="select"
              value={prefs.voiceName}
              onChange={(e) => setPref("voiceName", e.target.value)}
            >
              <option value="">Default voice</option>
              {voices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
            <p className="hint">
              Tip: in Microsoft Edge, voices marked "Natural" sound the most human. Pick an English (India) or Hindi voice if you like.
            </p>
          </section>

          <section className="set-section">
            <h3>Speaking speed · {prefs.voiceRate.toFixed(1)}x</h3>
            <input
              className="range"
              type="range"
              min="0.7"
              max="1.5"
              step="0.1"
              value={prefs.voiceRate}
              onChange={(e) => setPref("voiceRate", parseFloat(e.target.value))}
            />
          </section>

          <button
            className="btn"
            onClick={() =>
              speak("Hi, I am Rohan AI. This is how I sound. How can I help you today?", {
                voiceName: prefs.voiceName,
                rate: prefs.voiceRate,
              })
            }
          >
            <Volume2 size={15} />
            Test voice
          </button>
        </div>
      )}
    </Modal>
  );
}
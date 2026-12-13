"use client";

import { useState, useRef, useEffect } from "react";
import {
  Menu, Plus, MessageSquare, Search, ArrowUp, Square,
  PanelLeftClose, Trash2, ArrowDown, Sun, Moon, Paperclip, Mic,
  Settings, Compass, Check, Download, Command, ChevronDown, Type, Headphones,
} from "lucide-react";
import Message from "@/components/Message";
import Modal from "@/components/Modal";
import SettingsModal from "@/components/SettingsModal";
import ExploreModal from "@/components/ExploreModal";
import CommandPalette from "@/components/CommandPalette";
import { FONTS, ACCENTS, PERSONAS, SPEEDS } from "@/lib/options";
import { speak, stopSpeaking } from "@/lib/speech";

const STORAGE_KEY = "rohan-chats";
const ERR_MARK = "[[STREAM_ERROR]]";
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const DEFAULT_PREFS = {
  theme: "system", accent: "violet", size: "md", font: "inter",
  codeFont: "jetbrains", speed: "normal", persona: "default", custom: "",
  autoSpeak: false, voiceName: "", voiceRate: 1,
};

const suggestions = [
  { icon: "💻", title: "Build a website", text: "Help me build a modern website using Next.js" },
  { icon: "🧠", title: "Explain something", text: "Explain artificial intelligence in simple words" },
  { icon: "✍️", title: "Write something", text: "Write a professional email for my business" },
  { icon: "⚡", title: "Solve a problem", text: "Write a JavaScript function to reverse a string with examples" },
];

const placeholders = [
  "Message Rohan AI...",
  "Ask me to write some code...",
  "Explain a hard topic simply...",
  "Draft an email for me...",
  "Give me project ideas...",
];

function groupOf(ts) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = 86400000;
  if (ts >= start) return "Today";
  if (ts >= start - day) return "Yesterday";
  if (ts >= start - 7 * day) return "Previous 7 days";
  return "Older";
}
const GROUP_ORDER = ["Today", "Yesterday", "Previous 7 days", "Older"];

function spotlight(e) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

export default function Home() {
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [showScroll, setShowScroll] = useState(false);

  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [resolved, setResolved] = useState("light");

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [personaOpen, setPersonaOpen] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState("");
  const [greeting, setGreeting] = useState("YOUR AI ASSISTANT");
  const [phIndex, setPhIndex] = useState(0);
  const [listening, setListening] = useState(false);
  const [talkMode, setTalkMode] = useState(false);
  const [speakingNow, setSpeakingNow] = useState(false);

  const chatRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const recogRef = useRef(null);
  const atBottomRef = useRef(true);
  const toastTimer = useRef(null);
  const talkRef = useRef(false);
  const sendRef = useRef(null);
  const prefsRef = useRef(null);

  const targetRef = useRef("");
  const shownRef = useRef(0);
  const doneRef = useRef(false);

  const activeChat = chats.find((c) => c.id === activeId);
  const messages = activeChat?.messages || [];
  const persona = PERSONAS.find((p) => p.id === prefs.persona) || PERSONAS[0];

  const setPref = (k, v) => setPrefs((p) => ({ ...p, [k]: v }));
  prefsRef.current = prefs;

  function showToast(msg) {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2200);
  }

  /* ---------- load ---------- */
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (Array.isArray(saved)) setChats(saved);
      const p = JSON.parse(localStorage.getItem("rohan-prefs") || "null") || {};
      setPrefs({
        ...DEFAULT_PREFS,
        ...p,
        theme: p.theme || localStorage.getItem("rohan-theme") || "system",
        accent: p.accent || localStorage.getItem("rohan-accent") || "violet",
        size: p.size || localStorage.getItem("rohan-size") || "md",
      });
    } catch {}

    const h = new Date().getHours();
    setGreeting(h < 12 ? "GOOD MORNING ☀️" : h < 18 ? "GOOD AFTERNOON 🌤️" : "GOOD EVENING 🌙");
    if (window.innerWidth < 800) setSidebarOpen(false);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded || loading) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(chats)); } catch {}
  }, [chats, loading, loaded]);

  /* ---------- prefs -> DOM ---------- */
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem("rohan-prefs", JSON.stringify(prefs)); } catch {}

    const d = document.documentElement;
    d.setAttribute("data-accent", prefs.accent);
    d.setAttribute("data-size", prefs.size);
    d.setAttribute("data-font", prefs.font);
    d.setAttribute("data-code", prefs.codeFont);

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const r = prefs.theme === "system" ? (mq.matches ? "dark" : "light") : prefs.theme;
      d.setAttribute("data-theme", r);
      setResolved(r);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [prefs, loaded]);

  function toggleTheme() {
    setPref("theme", resolved === "dark" ? "light" : "dark");
  }

  /* ---------- placeholder rotation ---------- */
  useEffect(() => {
    if (messages.length > 0) return;
    const t = setInterval(() => setPhIndex((i) => (i + 1) % placeholders.length), 3500);
    return () => clearInterval(t);
  }, [messages.length]);

  /* ---------- Ctrl/Cmd + K ---------- */
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ---------- scrolling ---------- */
  useEffect(() => {
    const el = chatRef.current;
    if (el && atBottomRef.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    atBottomRef.current = true;
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [activeId]);

  function handleScroll() {
    const el = chatRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    atBottomRef.current = near;
    setShowScroll(!near);
  }

  function scrollToBottom() {
    const el = chatRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [input]);

  /* ---------- voice input + voice chat ---------- */
  function startListening(auto = false) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast("Voice input works in Chrome, Edge or Safari");
      talkRef.current = false;
      setTalkMode(false);
      return;
    }

    stopSpeaking();
    setSpeakingNow(false);
    recogRef.current?.abort?.();

    const r = new SR();
    r.lang = navigator.language || "en-US";
    r.interimResults = true;
    r.continuous = !auto;

    const existing = inputRef.current?.value.trim() || "";
    const base = auto || !existing ? "" : existing + " ";
    let finalText = "";

    r.onresult = (e) => {
      let t = "";
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      finalText = t;
      setInput(base + t);
    };
    r.onerror = (e) => {
      setListening(false);
      if (e.error === "not-allowed") {
        showToast("Microphone permission denied");
        talkRef.current = false;
        setTalkMode(false);
      }
    };
    r.onend = () => {
      setListening(false);
      if (auto && talkRef.current) {
        const t = finalText.trim();
        if (t) sendRef.current?.(t);
        else setTimeout(() => talkRef.current && startListening(true), 400);
      }
    };

    recogRef.current = r;
    try {
      r.start();
      setListening(true);
    } catch {}
  }

  function toggleVoice() {
    if (listening) recogRef.current?.stop();
    else startListening(false);
  }

  function toggleTalk() {
    if (talkRef.current) {
      talkRef.current = false;
      setTalkMode(false);
      recogRef.current?.abort?.();
      stopSpeaking();
      setSpeakingNow(false);
      setListening(false);
      return;
    }
    talkRef.current = true;
    setTalkMode(true);
    startListening(true);
  }

  /* ---------- chat ---------- */
  function setAssistantText(chatId, text) {
    setChats((cs) =>
      cs.map((c) => {
        if (c.id !== chatId) return c;
        const msgs = c.messages.slice();
        const last = msgs.length - 1;
        if (last >= 0 && msgs[last].role === "assistant") {
          msgs[last] = { ...msgs[last], content: text };
        }
        return { ...c, messages: msgs };
      })
    );
  }

  function startTyper(chatId) {
    const sp = SPEEDS[prefs.speed] || SPEEDS.normal;
    return new Promise((resolve) => {
      const timer = setInterval(() => {
        const target = targetRef.current;
        if (shownRef.current < target.length) {
          const remaining = target.length - shownRef.current;
          const step = Math.max(sp.min, Math.ceil(remaining / sp.div));
          shownRef.current = Math.min(target.length, shownRef.current + step);
          setAssistantText(chatId, target.slice(0, shownRef.current));
        } else if (doneRef.current) {
          clearInterval(timer);
          resolve();
        }
      }, sp.ms);
    });
  }

  async function runChat(chatId, history) {
    setLoading(true);
    setError("");
    atBottomRef.current = true;

    setChats((cs) =>
      cs.map((c) =>
        c.id === chatId
          ? { ...c, messages: [...history, { role: "assistant", content: "" }], updatedAt: Date.now() }
          : c
      )
    );

    targetRef.current = "";
    shownRef.current = 0;
    doneRef.current = false;

    let failed = false;
    const controller = new AbortController();
    abortRef.current = controller;
    const typing = startTyper(chatId);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history, persona: prefs.persona, custom: prefs.custom }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || data.message || "Unable to get a response.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        targetRef.current += decoder.decode(value, { stream: true });

        const idx = targetRef.current.indexOf(ERR_MARK);
        if (idx >= 0) {
          failed = true;
          setError(targetRef.current.slice(idx + ERR_MARK.length) || "Stream failed.");
          targetRef.current = targetRef.current.slice(0, idx);
          break;
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        failed = true;
        setError(err.message || "Something went wrong. Please try again.");
      }
    } finally {
      doneRef.current = true;
    }

    await typing;

    setChats((cs) =>
      cs.map((c) => {
        if (c.id !== chatId) return c;
        const last = c.messages[c.messages.length - 1];
        if (last?.role === "assistant" && !last.content) {
          return { ...c, messages: c.messages.slice(0, -1) };
        }
        return c;
      })
    );

    abortRef.current = null;
    setLoading(false);
    inputRef.current?.focus();

    const finalText = targetRef.current;
    const p = prefsRef.current;

    if (talkRef.current && failed) {
      talkRef.current = false;
      setTalkMode(false);
    } else if ((p.autoSpeak || talkRef.current) && finalText.trim()) {
      setSpeakingNow(true);
      speak(finalText, {
        voiceName: p.voiceName,
        rate: p.voiceRate,
        onEnd: () => {
          setSpeakingNow(false);
          if (talkRef.current) startListening(true);
        },
        onCancel: () => setSpeakingNow(false),
      });
    } else if (talkRef.current) {
      startListening(true);
    }
  }

  function sendMessage(text = input) {
    const value = text.trim();
    if (!value || loading) return;
    recogRef.current?.stop();
    stopSpeaking();
    setSpeakingNow(false);

    const userMsg = { role: "user", content: value };
    let chatId = activeId;
    let history;

    if (!chatId) {
      chatId = uid();
      history = [userMsg];
      setChats((cs) => [
        { id: chatId, title: value.slice(0, 40), messages: history, updatedAt: Date.now() },
        ...cs,
      ]);
      setActiveId(chatId);
    } else {
      history = [...messages, userMsg];
    }

    setInput("");
    runChat(chatId, history);
  }
  sendRef.current = sendMessage;

  function stopGenerating() {
    abortRef.current?.abort();
    targetRef.current = targetRef.current.slice(0, shownRef.current);
  }

  function regenerate() {
    if (loading || !activeId) return;
    const msgs = [...messages];
    if (msgs[msgs.length - 1]?.role === "assistant") msgs.pop();
    if (!msgs.length) return;
    runChat(activeId, msgs);
  }

  function newChat() {
    stopSpeaking();
    setSpeakingNow(false);
    if (loading) stopGenerating();
    setActiveId(null);
    setInput("");
    setError("");
    if (window.innerWidth < 800) setSidebarOpen(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  function openChat(id) {
    if (loading) return;
    setActiveId(id);
    setError("");
    if (window.innerWidth < 800) setSidebarOpen(false);
  }

  function exportChat() {
    if (!activeChat || !messages.length) {
      showToast("Nothing to export yet");
      return;
    }
    const md =
      `# ${activeChat.title}\n\n` +
      messages
        .map((m) => `**${m.role === "user" ? "You" : "Rohan AI"}**\n\n${m.content}`)
        .join("\n\n---\n\n");
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = activeChat.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "chat";
    a.href = url;
    a.download = `${slug}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Chat exported");
  }

  function askDeleteChat(id, e) {
    e.stopPropagation();
    if (loading && id === activeId) return;
    setDialog({
      title: "Delete this chat?",
      text: "This conversation will be removed permanently.",
      label: "Delete",
      action: () => {
        setChats((cs) => cs.filter((c) => c.id !== id));
        if (id === activeId) setActiveId(null);
        showToast("Chat deleted");
      },
    });
  }

  function askClearAll() {
    setDialog({
      title: "Clear all chats?",
      text: "Every saved conversation in this browser will be deleted.",
      label: "Clear all",
      action: () => {
        if (loading) stopGenerating();
        setChats([]);
        setActiveId(null);
        setSettingsOpen(false);
        showToast("All chats cleared");
      },
    });
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  /* ---------- command palette items ---------- */
  function buildCommands() {
    return [
      { id: "new", group: "Actions", label: "New chat", icon: <Plus size={16} />, run: newChat },
      { id: "theme", group: "Actions", label: "Toggle light / dark mode", icon: resolved === "dark" ? <Sun size={16} /> : <Moon size={16} />, run: toggleTheme },
      { id: "talk", group: "Actions", label: talkMode ? "End voice chat" : "Start voice chat (hands-free)", icon: <Headphones size={16} />, run: toggleTalk },
      { id: "voice", group: "Actions", label: listening ? "Stop voice input" : "Start voice input", icon: <Mic size={16} />, run: toggleVoice },
      { id: "autospeak", group: "Actions", label: prefs.autoSpeak ? "Turn off auto-speak" : "Turn on auto-speak", icon: <Mic size={16} />, run: () => setPref("autoSpeak", !prefs.autoSpeak) },
      { id: "export", group: "Actions", label: "Export current chat (.md)", icon: <Download size={16} />, run: exportChat },
      { id: "explore", group: "Actions", label: "Explore prompts", icon: <Compass size={16} />, run: () => setExploreOpen(true) },
      { id: "settings", group: "Actions", label: "Open settings", icon: <Settings size={16} />, run: () => setSettingsOpen(true) },
      { id: "clear", group: "Actions", label: "Clear all chats", icon: <Trash2 size={16} />, run: askClearAll },
      ...PERSONAS.map((p) => ({
        id: "p-" + p.id, group: "Personas", label: `Persona: ${p.name}`, icon: <span>{p.icon}</span>,
        run: () => { setPref("persona", p.id); showToast(`Persona: ${p.name}`); },
      })),
      ...FONTS.map((f) => ({
        id: "f-" + f.id, group: "Fonts", label: `Font: ${f.name}`, icon: <Type size={16} />,
        run: () => { setPref("font", f.id); showToast(`Font: ${f.name}`); },
      })),
      ...ACCENTS.map((a) => ({
        id: "a-" + a.id, group: "Accent colors", label: `Accent: ${a.label}`,
        icon: <i className="dot-accent" style={{ background: a.bg }} />,
        run: () => setPref("accent", a.id),
      })),
      ...chats.slice(0, 10).map((c) => ({
        id: "c-" + c.id, group: "Recent chats", label: c.title, icon: <MessageSquare size={16} />,
        run: () => openChat(c.id),
      })),
    ];
  }

  const filtered = chats
    .filter((c) => c.title.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const groups = GROUP_ORDER.map((label) => ({
    label,
    items: filtered.filter((c) => groupOf(c.updatedAt || 0) === label),
  })).filter((g) => g.items.length);

  return (
    <main className="app-shell">
      <div className="bg-orbs" aria-hidden="true">
        <i /><i /><i />
      </div>
      <div className="bg-grid" aria-hidden="true" />

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <aside className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
        <div className="sidebar-top">
          <div className="brand">
            <div className="brand-icon has-img">
              <img src="/logo.png" alt="Rohan AI" />
            </div>
            <span>Rohan <b>AI</b></span>
          </div>
          <button className="icon-button" onClick={() => setSidebarOpen(false)} title="Close sidebar">
            <PanelLeftClose size={19} />
          </button>
        </div>

        <button className="new-chat-button" onClick={newChat}>
          <Plus size={18} />
          <span>New chat</span>
        </button>

        <div className="search-box">
          <Search size={15} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search chats" />
        </div>

        <div className="chat-list">
          {groups.length === 0 ? (
            <p className="empty-history">
              {chats.length ? "No chats found." : "Your conversations will appear here."}
            </p>
          ) : (
            groups.map((g) => (
              <div key={g.label}>
                <p className="section-label">{g.label.toUpperCase()}</p>
                {g.items.map((c) => (
                  <div
                    key={c.id}
                    className={`chat-item ${c.id === activeId ? "active" : ""}`}
                    onClick={() => openChat(c.id)}
                  >
                    <MessageSquare size={16} />
                    <span>{c.title}</span>
                    <button className="chat-delete" onClick={(e) => askDeleteChat(c.id, e)} title="Delete chat">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        <div className="sidebar-bottom">
          <button className="nav-item" onClick={() => setPaletteOpen(true)}>
            <Command size={18} />
            <span>Command palette</span>
            <kbd className="nav-kbd">Ctrl K</kbd>
          </button>
          <button className="nav-item" onClick={() => setExploreOpen(true)}>
            <Compass size={18} />
            <span>Explore prompts</span>
          </button>
          <button className="nav-item" onClick={() => setSettingsOpen(true)}>
            <Settings size={18} />
            <span>Settings</span>
          </button>
          <div className="profile">
            <div className="profile-avatar">R</div>
            <div className="profile-info">
              <strong>Rohan AI User</strong>
              <span>Personal workspace</span>
            </div>
          </div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            {!sidebarOpen && (
              <button className="icon-button" onClick={() => setSidebarOpen(true)} title="Open sidebar">
                <Menu size={21} />
              </button>
            )}
            <span className="model-label">
              <span className="online-dot" />
              Rohan AI
            </span>

            <div className="persona-wrap">
              <button className="persona-btn" onClick={() => setPersonaOpen((o) => !o)}>
                <span>{persona.icon}</span>
                <b>{persona.name}</b>
                <ChevronDown size={14} />
              </button>
              {personaOpen && (
                <>
                  <div className="menu-backdrop" onClick={() => setPersonaOpen(false)} />
                  <div className="persona-menu">
                    {PERSONAS.map((p) => (
                      <button
                        key={p.id}
                        className={prefs.persona === p.id ? "active" : ""}
                        onClick={() => {
                          setPref("persona", p.id);
                          setPersonaOpen(false);
                          showToast(`Persona: ${p.name}`);
                        }}
                      >
                        <span className="p-icon">{p.icon}</span>
                        <span className="p-text"><b>{p.name}</b><em>{p.desc}</em></span>
                        {prefs.persona === p.id && <Check size={15} />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="topbar-right">
            {messages.length > 0 && (
              <button className="icon-button" onClick={exportChat} title="Export chat">
                <Download size={19} />
              </button>
            )}
            <button className="icon-button" onClick={() => setPaletteOpen(true)} title="Command palette (Ctrl K)">
              <Command size={19} />
            </button>
            <button className="icon-button theme-toggle" onClick={toggleTheme} title="Toggle theme">
              <span key={resolved} className="theme-icon">
                {resolved === "dark" ? <Sun size={19} /> : <Moon size={19} />}
              </span>
            </button>
            <button className="share-button" onClick={newChat}>
              <Plus size={16} />
              <span>New chat</span>
            </button>
          </div>
        </header>

        <div className="chat-area" ref={chatRef} onScroll={handleScroll}>
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-icon has-img">
                <img src="/logo.png" alt="Rohan AI" />
                <span className="ring" />
                <span className="ring r2" />
              </div>
              <p className="welcome-eyebrow">{greeting}</p>
              <h1>
                What can I <span className="gradient-text">help</span> you with?
              </h1>
              <p className="welcome-description">
                Ask Rohan anything. Get ideas, write code, solve problems, and get things done.
              </p>

              <div className="suggestion-grid">
                {suggestions.map((item) => (
                  <button
                    key={item.title}
                    className="suggestion-card"
                    onMouseMove={spotlight}
                    onClick={() => sendMessage(item.text)}
                  >
                    <span className="suggestion-icon">{item.icon}</span>
                    <span className="suggestion-title">{item.title}</span>
                    <span className="suggestion-text">{item.text}</span>
                  </button>
                ))}
              </div>

              <button className="explore-link" onClick={() => setExploreOpen(true)}>
                <Compass size={15} />
                Browse more prompts
              </button>
            </div>
          ) : (
            <div className="messages">
              {messages.map((m, i) => {
                const isLast = i === messages.length - 1;
                return (
                  <Message
                    key={i}
                    message={m}
                    isLast={isLast}
                    streaming={loading && isLast && m.role === "assistant"}
                    onRegenerate={regenerate}
                    voiceName={prefs.voiceName}
                    voiceRate={prefs.voiceRate}
                  />
                );
              })}
            </div>
          )}
        </div>

        {showScroll && messages.length > 0 && (
          <button className="scroll-down" onClick={scrollToBottom} title="Scroll to bottom">
            <ArrowDown size={18} />
          </button>
        )}

        <div className="composer-area">
          {(talkMode || speakingNow) && (
            <div className="talk-bar">
              <div className={`orb ${listening ? "listen" : speakingNow ? "speak" : "think"}`}>
                <i /><i /><i />
              </div>
              <span>
                {listening ? "Listening… speak now" : loading ? "Thinking…" : speakingNow ? "Speaking…" : "Voice chat on"}
              </span>
              <button
                onClick={
                  talkMode
                    ? toggleTalk
                    : () => {
                        stopSpeaking();
                        setSpeakingNow(false);
                      }
                }
              >
                {talkMode ? "End" : "Stop"}
              </button>
            </div>
          )}

          {error && <div className="error-message">{error}</div>}

          <div className="composer-wrap">
            <div className="composer">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={listening ? "Listening… speak now" : messages.length === 0 ? placeholders[phIndex] : "Message Rohan AI..."}
                rows={1}
              />

              <div className="composer-actions">
                <button className="composer-tool" title="Attach files (coming soon)" disabled>
                  <Paperclip size={19} />
                </button>

                {listening && (
                  <div className="wave" aria-hidden="true">
                    <i /><i /><i /><i /><i /><i /><i />
                    <span>Listening…</span>
                  </div>
                )}

                <div className="composer-right">
                  <button
                    className={`composer-tool ${talkMode ? "talk-on" : ""}`}
                    onClick={toggleTalk}
                    title="Voice chat (hands-free)"
                  >
                    <Headphones size={19} />
                  </button>

                  <button
                    className={`composer-tool mic ${listening ? "listening" : ""}`}
                    onClick={toggleVoice}
                    title={listening ? "Stop listening" : "Voice input"}
                  >
                    <Mic size={19} />
                  </button>

                  {loading ? (
                    <button className="send-button stop" onClick={stopGenerating} title="Stop generating">
                      <Square size={15} fill="currentColor" />
                    </button>
                  ) : (
                    <button
                      className="send-button"
                      onClick={() => sendMessage()}
                      disabled={!input.trim()}
                      title="Send message"
                    >
                      <ArrowUp size={19} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <p className="disclaimer">
            Rohan AI can make mistakes. Check important information. · <span>Enter</span> to send,{" "}
            <span>Shift + Enter</span> for new line
          </p>
        </div>
      </section>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        commands={paletteOpen ? buildCommands() : []}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        prefs={prefs}
        setPref={setPref}
        chatCount={chats.length}
        onClearAll={askClearAll}
      />

      <ExploreModal
        open={exploreOpen}
        onClose={() => setExploreOpen(false)}
        onPick={(text) => sendMessage(text)}
      />

      <Modal
        open={!!dialog}
        onClose={() => setDialog(null)}
        size="sm"
        title={dialog?.title}
        subtitle={dialog?.text}
        icon={<Trash2 size={20} />}
      >
        <div className="confirm-actions">
          <button className="btn ghost" onClick={() => setDialog(null)}>Cancel</button>
          <button
            className="btn danger solid"
            onClick={() => {
              dialog?.action();
              setDialog(null);
            }}
          >
            {dialog?.label || "Confirm"}
          </button>
        </div>
      </Modal>

      <div className={`toast ${toast ? "show" : ""}`}>
        <Check size={15} />
        {toast}
      </div>
    </main>
  );
}
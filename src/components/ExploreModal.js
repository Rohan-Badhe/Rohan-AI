"use client";

import { useState } from "react";
import { Compass, Search } from "lucide-react";
import Modal from "./Modal";

const TEMPLATES = [
  { cat: "Images", icon: "🎨", title: "Cinematic artwork", text: "Generate a cinematic 16:9 image of a futuristic floating library above the clouds at golden hour" },
  { cat: "Images", icon: "✨", title: "Minimalist logo", text: "Generate a sleek minimalist vector-style logo for a modern coffee brand called Aura Roast" },
  { cat: "Docs", icon: "📊", title: "Excel budget tracker", text: "Create an Excel spreadsheet (.xlsx) for a monthly personal budget with income, expenses, savings, and SUM formulas" },
  { cat: "Docs", icon: "📈", title: "Sales dashboard (.xlsx)", text: "Generate a multi-sheet Excel workbook comparing Q1-Q4 regional sales, growth %, and a summary tab with formulas" },
  { cat: "Docs", icon: "📽️", title: "PowerPoint pitch deck", text: "Create a 6-slide PowerPoint presentation (.pptx) pitching an AI productivity app with metrics and speaker notes" },
  { cat: "Docs", icon: "📝", title: "Word project proposal", text: "Create a professional Word document (.docx) for a website redesign project proposal with timeline and pricing table" },
  { cat: "Docs", icon: "📄", title: "PDF study guide", text: "Generate a styled PDF guide summarizing key principles of system design with callouts and comparison tables" },
  { cat: "Code", icon: "⚛️", title: "React component", text: "Create a reusable React button component with variants and loading state" },
  { cat: "Code", icon: "🐍", title: "Python script", text: "Write a Python script that renames all files in a folder by date" },
  { cat: "Write", icon: "📧", title: "Professional email", text: "Write a polite follow-up email to a client who has not replied in a week" },
  { cat: "Learn", icon: "🧠", title: "Explain simply", text: "Explain how the internet works like I am 12 years old" },
  { cat: "Ideas", icon: "💡", title: "Startup ideas", text: "Give me 5 small business ideas I can start with low investment" },
];

const CATS = ["All", "Images", "Docs", "Code", "Write", "Learn", "Ideas"];

export default function ExploreModal({ open, onClose, onPick }) {
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");

  const list = TEMPLATES.filter(
    (t) =>
      (cat === "All" || t.cat === cat) &&
      (t.title + t.text).toLowerCase().includes(q.toLowerCase())
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Explore"
      subtitle="Pick a ready-made prompt for images, documents, code, or learning."
      icon={<Compass size={20} />}
    >
      <div className="explore-tools">
        <div className="search-box">
          <Search size={15} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search prompts" />
        </div>
        <div className="chips">
          {CATS.map((c) => (
            <button key={c} className={cat === c ? "active" : ""} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="template-grid">
        {list.map((t, i) => (
          <button
            key={t.title}
            className="template-card"
            style={{ animationDelay: `${i * 35}ms` }}
            onClick={() => {
              onPick(t.text);
              onClose();
            }}
          >
            <span className="template-icon">{t.icon}</span>
            <span className="template-title">{t.title}</span>
            <span className="template-text">{t.text}</span>
            <span className="template-cat">{t.cat}</span>
          </button>
        ))}
        {list.length === 0 && <p className="empty-history">No prompts found.</p>}
      </div>
    </Modal>
  );
}

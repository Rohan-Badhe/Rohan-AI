"use client";

import { useState } from "react";
import { Compass, Search } from "lucide-react";
import Modal from "./Modal";

const TEMPLATES = [
  { cat: "Code", icon: "⚛️", title: "React component", text: "Create a reusable React button component with variants and loading state" },
  { cat: "Code", icon: "🐍", title: "Python script", text: "Write a Python script that renames all files in a folder by date" },
  { cat: "Code", icon: "🐞", title: "Debug my code", text: "Help me debug this code. I will paste it in my next message." },
  { cat: "Code", icon: "🗄️", title: "SQL query", text: "Write a SQL query to find the top 5 customers by total spending" },
  { cat: "Write", icon: "📧", title: "Professional email", text: "Write a polite follow-up email to a client who has not replied in a week" },
  { cat: "Write", icon: "📝", title: "Blog post", text: "Write a short blog post about the benefits of learning to code" },
  { cat: "Write", icon: "💼", title: "Cover letter", text: "Write a cover letter for a junior web developer position" },
  { cat: "Learn", icon: "🧠", title: "Explain simply", text: "Explain how the internet works like I am 12 years old" },
  { cat: "Learn", icon: "📚", title: "Study plan", text: "Create a 4-week study plan to learn JavaScript from scratch" },
  { cat: "Learn", icon: "🌍", title: "Quick facts", text: "Give me 5 surprising facts about space" },
  { cat: "Ideas", icon: "💡", title: "Startup ideas", text: "Give me 5 small business ideas I can start with low investment" },
  { cat: "Ideas", icon: "🎯", title: "Project ideas", text: "Suggest 6 portfolio project ideas for a beginner full-stack developer" },
];

const CATS = ["All", "Code", "Write", "Learn", "Ideas"];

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
      subtitle="Pick a ready-made prompt and start chatting."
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
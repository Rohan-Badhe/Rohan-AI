export const FONTS = [
  { id: "inter", name: "Inter", desc: "Clean & neutral", v: "--f-inter" },
  { id: "poppins", name: "Poppins", desc: "Friendly & round", v: "--f-poppins" },
  { id: "space", name: "Space Grotesk", desc: "Techy & bold", v: "--f-space" },
  { id: "outfit", name: "Outfit", desc: "Modern geometric", v: "--f-outfit" },
  { id: "jakarta", name: "Plus Jakarta Sans", desc: "Elegant & sharp", v: "--f-jakarta" },
  { id: "dm", name: "DM Sans", desc: "Soft & minimal", v: "--f-dm" },
  { id: "sora", name: "Sora", desc: "Futuristic", v: "--f-sora" },
  { id: "manrope", name: "Manrope", desc: "Smooth & premium", v: "--f-manrope" },
  { id: "lexend", name: "Lexend", desc: "Easy to read", v: "--f-lexend" },
  { id: "playfair", name: "Playfair Display", desc: "Classic serif", v: "--f-playfair" },
];

export const CODE_FONTS = [
  { id: "jetbrains", name: "JetBrains Mono", v: "--f-jetbrains" },
  { id: "fira", name: "Fira Code", v: "--f-fira" },
  { id: "source", name: "Source Code Pro", v: "--f-source" },
  { id: "plex", name: "IBM Plex Mono", v: "--f-plex" },
];

export const ACCENTS = [
  { id: "violet", label: "Violet", bg: "linear-gradient(135deg,#7c5cff,#c026d3)" },
  { id: "blue", label: "Ocean", bg: "linear-gradient(135deg,#3b82f6,#06b6d4)" },
  { id: "emerald", label: "Emerald", bg: "linear-gradient(135deg,#10b981,#84cc16)" },
  { id: "rose", label: "Rose", bg: "linear-gradient(135deg,#f43f5e,#f97316)" },
  { id: "amber", label: "Sunset", bg: "linear-gradient(135deg,#f59e0b,#ef4444)" },
];

export const PERSONAS = [
  { id: "default", name: "Assistant", icon: "✨", desc: "Balanced and helpful", prompt: "" },
  { id: "coder", name: "Code Expert", icon: "💻", desc: "Senior engineer mindset", prompt: "Act as a senior software engineer. Give clean, modern, well-commented code, explain the reasoning briefly, mention edge cases and best practices." },
  { id: "teacher", name: "Teacher", icon: "🎓", desc: "Explains step by step", prompt: "Act as a patient teacher. Explain step by step with simple words, real-life examples and analogies. End with a one-line summary." },
  { id: "writer", name: "Creative Writer", icon: "✍️", desc: "Vivid and expressive", prompt: "Act as a creative writer. Use vivid language, strong structure and a natural, engaging tone." },
  { id: "concise", name: "Concise", icon: "⚡", desc: "Short and direct", prompt: "Be extremely concise. Answer in as few words as possible. Use bullet points. No filler." },
  { id: "friend", name: "Friendly Buddy", icon: "😄", desc: "Casual and fun", prompt: "Talk like a friendly, witty buddy. Casual tone, light humor, occasional emojis, but stay accurate." },
];

export const SPEEDS = {
  slow: { ms: 30, div: 60, min: 1 },
  normal: { ms: 22, div: 22, min: 2 },
  fast: { ms: 16, div: 8, min: 4 },
  instant: { ms: 16, div: 1, min: 1 },
};
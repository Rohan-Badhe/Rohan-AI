import { GoogleGenAI } from "@google/genai";

let cachedClient = null;
let cachedKey = "";

export function getGemini() {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is missing on the server. In Vercel, add GEMINI_API_KEY under Settings -> Environment Variables (Production & Preview) and Redeploy."
    );
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedKey = apiKey;
  }
  return cachedClient;
}

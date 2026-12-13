import { NextResponse } from "next/server";
import { gemini } from "@/lib/gemini";
import { PERSONAS } from "@/lib/options";



const BASE =
  "You are Rohan AI, a helpful, intelligent and friendly AI assistant. Give clear and useful answers. Always put code inside fenced markdown code blocks with the language name.";

export async function POST(request) {
  try {
    const { messages, persona, custom } = await request.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "Please send a message." }, { status: 400 });
    }

    const history = messages
      .filter((m) => ["user", "assistant"].includes(m.role) && typeof m.content === "string" && m.content.trim())
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

    const p = PERSONAS.find((x) => x.id === persona);
    let system = BASE;
    if (p?.prompt) system += "\n\nPersona: " + p.prompt;
    if (typeof custom === "string" && custom.trim()) {
      system += "\n\nThe user's custom instructions (follow them):\n" + custom.trim().slice(0, 800);
    }

    const stream = await gemini.models.generateContentStream({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents: history,
      config: { systemInstruction: system },
    });

    const encoder = new TextEncoder();

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            if (chunk.text) controller.enqueue(encoder.encode(chunk.text));
          }
        } catch (err) {
          console.error("Stream error:", err);
          controller.enqueue(encoder.encode(`\n[[STREAM_ERROR]]${err.message || "Stream failed."}`));
        }
        controller.close();
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (error) {
    console.error("Gemini API error:", error);
    return NextResponse.json({ error: error.message || "Gemini request failed." }, { status: 500 });
  }
}
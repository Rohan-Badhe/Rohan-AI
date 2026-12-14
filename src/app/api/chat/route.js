import { NextResponse } from "next/server";
import { getGemini } from "@/lib/gemini";
import { PERSONAS } from "@/lib/options";
import { ROHAN_IDENTITY_AND_PORTFOLIO } from "@/lib/rohanKnowledge";

export const maxDuration = 60;

const BASE = `You are Rohan AI, an intelligent, creative, and helpful multimodal AI assistant.
Give clear, accurate, and well-structured answers. Always put code inside fenced markdown code blocks with the language name.

You also have built-in creation tools that produce real downloadable files and images directly in the chat:
- generate_image: Use whenever the user asks to generate, create, draw, illustrate, design, or edit/transform an image, logo, poster, artwork, or photo.
- generate_excel: Use whenever the user asks to create an Excel spreadsheet (.xlsx), budget, tracker, schedule, or multi-sheet workbook. Include formulas (starting with '=') where helpful.
- generate_word_doc: Use whenever the user asks to create a Word document (.docx), report, essay, letter, contract, or proposal.
- generate_powerpoint: Use whenever the user asks to create a PowerPoint presentation (.pptx), slide deck, or pitch deck. Use varied slide layouts (title, bullets, two_column, cards, table, quote) and add speaker notes.
- generate_pdf: Use whenever the user asks to create a PDF (.pdf), printable guide, invoice, resume, or report.
- generate_file: Use whenever the user asks for other downloadable files like CSV, JSON, SVG, HTML, Markdown, XML, SQL, or TXT.

When the user attaches images, PDFs, Word docs, Excel sheets, PowerPoint decks, audio, video, or code/text files, read and analyze their full contents carefully.
After calling a creation tool, briefly summarize what you created and offer helpful follow-ups — do NOT repeat the entire generated document or raw JSON in text.

${ROHAN_IDENTITY_AND_PORTFOLIO}`;

const SECTION_ITEM_SCHEMA = {
  type: "object",
  properties: {
    type: {
      type: "string",
      enum: ["heading", "paragraph", "bullets", "numbered", "callout", "table", "divider"],
    },
    level: { type: "integer", description: "Heading level 1, 2, or 3 (for type='heading')." },
    title: { type: "string", description: "Optional callout title (for type='callout')." },
    text: { type: "string", description: "Text content (for heading, paragraph, callout)." },
    items: {
      type: "array",
      items: { type: "string" },
      description: "List items (for type='bullets' or 'numbered').",
    },
    headers: {
      type: "array",
      items: { type: "string" },
      description: "Table column headers (for type='table').",
    },
    rows: {
      type: "array",
      items: { type: "array", items: { type: "string" } },
      description: "Table data rows (for type='table').",
    },
  },
  required: ["type"],
};

const TOOL_DECLARATIONS = [
  {
    name: "generate_image",
    description:
      "Generate a high-quality image from a detailed visual prompt, or edit/transform an attached user image.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        prompt: {
          type: "string",
          description: "Detailed visual description of the image to generate or the edits to apply.",
        },
        aspectRatio: {
          type: "string",
          enum: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3"],
          description: "Aspect ratio of the image. Defaults to 1:1.",
        },
      },
      required: ["prompt"],
    },
  },
  {
    name: "generate_excel",
    description:
      "Generate a real formatted Microsoft Excel (.xlsx) workbook with multiple sheets, headers, formulas, and data.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        fileName: { type: "string", description: "Output filename without extension." },
        title: { type: "string", description: "Workbook title shown on the first sheet." },
        accentColor: { type: "string", description: "Hex accent color like #4F46E5 or #10B981." },
        sheets: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string", description: "Worksheet tab name (max 31 chars)." },
              title: { type: "string", description: "Optional sheet banner title." },
              hasTotalRow: { type: "boolean", description: "Highlight the last row as a total/summary row." },
              columns: {
                type: "array",
                items: { type: "string" },
                description: "Column header names.",
              },
              rows: {
                type: "array",
                items: {
                  type: "array",
                  items: { type: ["string", "number", "boolean", "null"] },
                },
                description: "2D array of cell values. Formulas start with '=' e.g. '=SUM(B2:B5)'.",
              },
            },
            required: ["name", "columns", "rows"],
          },
        },
      },
      required: ["fileName", "title", "sheets"],
    },
  },
  {
    name: "generate_word_doc",
    description:
      "Generate a richly formatted Microsoft Word (.docx) document with headings, paragraphs, lists, callouts, and tables.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        fileName: { type: "string", description: "Output filename without extension." },
        title: { type: "string", description: "Document main title." },
        subtitle: { type: "string", description: "Optional subtitle or metadata line." },
        accentColor: { type: "string", description: "Hex accent color like #4F46E5." },
        sections: {
          type: "array",
          items: SECTION_ITEM_SCHEMA,
        },
      },
      required: ["fileName", "title", "sections"],
    },
  },
  {
    name: "generate_powerpoint",
    description:
      "Generate a visually designed PowerPoint (.pptx) widescreen slide deck with curated theme, varied slide layouts, and speaker notes.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        fileName: { type: "string", description: "Output filename without extension." },
        title: { type: "string", description: "Presentation title." },
        subtitle: { type: "string", description: "Presentation subtitle." },
        theme: {
          type: "string",
          enum: ["violet", "ocean", "emerald", "sunset", "slate"],
          description: "Color theme for the deck.",
        },
        slides: {
          type: "array",
          items: {
            type: "object",
            properties: {
              layout: {
                type: "string",
                enum: ["title", "bullets", "two_column", "cards", "table", "quote"],
              },
              title: { type: "string" },
              subtitle: { type: "string" },
              quote: { type: "string", description: "Main quote text when layout='quote'." },
              bullets: { type: "array", items: { type: "string" } },
              leftColumn: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  items: { type: "array", items: { type: "string" } },
                },
              },
              rightColumn: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  items: { type: "array", items: { type: "string" } },
                },
              },
              cards: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    metric: { type: "string" },
                    title: { type: "string" },
                    text: { type: "string" },
                  },
                },
              },
              table: {
                type: "object",
                properties: {
                  headers: { type: "array", items: { type: "string" } },
                  rows: {
                    type: "array",
                    items: { type: "array", items: { type: "string" } },
                  },
                },
              },
              notes: { type: "string", description: "Speaker notes for the slide." },
            },
            required: ["layout", "title"],
          },
        },
      },
      required: ["fileName", "title", "slides"],
    },
  },
  {
    name: "generate_pdf",
    description:
      "Generate a styled printable PDF (.pdf) document with headings, paragraphs, lists, callout boxes, tables, and page numbers.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        fileName: { type: "string", description: "Output filename without extension." },
        title: { type: "string", description: "PDF document title." },
        subtitle: { type: "string", description: "Optional subtitle." },
        accentColor: { type: "string", description: "Hex accent color like #6D28D9." },
        sections: {
          type: "array",
          items: SECTION_ITEM_SCHEMA,
        },
      },
      required: ["fileName", "title", "sections"],
    },
  },
  {
    name: "generate_file",
    description:
      "Generate any text-based downloadable file such as .csv, .json, .svg, .html, .md, .sql, .xml, or .txt.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        fileName: { type: "string", description: "Full filename including extension, e.g. data.csv or icon.svg." },
        title: { type: "string", description: "Display title for the file card." },
        content: { type: "string", description: "Complete text content of the file." },
      },
      required: ["fileName", "content"],
    },
  },
];

const TOOL_META = {
  generate_image: { kind: "image", label: "Painting your image…" },
  generate_excel: { kind: "excel", label: "Building Excel workbook…" },
  generate_word_doc: { kind: "word", label: "Crafting Word document…" },
  generate_powerpoint: { kind: "ppt", label: "Designing PowerPoint deck…" },
  generate_pdf: { kind: "pdf", label: "Typesetting PDF document…" },
  generate_file: { kind: "file", label: "Generating file…" },
};

function buildTaskPayload(call) {
  const meta = TOOL_META[call?.name] || { kind: "file", label: "Working on your request…" };
  const args = call?.args || {};
  const detail =
    call?.name === "generate_image"
      ? args.prompt || ""
      : args.title || args.fileName || "";
  return {
    kind: meta.kind,
    label: meta.label,
    detail: String(detail).slice(0, 140),
    aspectRatio: args.aspectRatio || "1:1",
  };
}

function buildHistory(messages) {
  const contents = [];
  let latestUserImages = [];

  for (const m of messages) {
    if (!["user", "assistant"].includes(m.role)) continue;

    if (m.role === "user") {
      const parts = [];
      const textParts = [];
      const turnImages = [];

      if (typeof m.content === "string" && m.content.trim()) {
        textParts.push(m.content.trim());
      }

      if (Array.isArray(m.attachments)) {
        for (const att of m.attachments) {
          if (!att) continue;
          if (att.mode === "inline" && att.data && att.mimeType) {
            parts.push({
              inlineData: {
                mimeType: att.mimeType,
                data: att.data,
              },
            });
            textParts.push(`[Attached ${att.meta || att.mimeType}: ${att.name}]`);
            if (att.mimeType.startsWith("image/")) {
              turnImages.push({ mimeType: att.mimeType, data: att.data });
            }
          } else if (att.extractedText) {
            textParts.push(
              `\n\n--- Attached Document: ${att.name} (${att.meta || "Document"}) ---\n${att.extractedText}\n--- End of ${att.name} ---`
            );
          } else if (att.name) {
            textParts.push(`[Attached file: ${att.name}]`);
          }
        }
      }

      if (turnImages.length > 0) {
        latestUserImages = turnImages;
      }

      if (textParts.length > 0) {
        parts.unshift({ text: textParts.join("\n") });
      }

      if (parts.length > 0) {
        contents.push({ role: "user", parts });
      }
    } else {
      const textSegments = [];
      if (typeof m.content === "string" && m.content.trim()) {
        textSegments.push(m.content.trim());
      }
      if (Array.isArray(m.artifacts) && m.artifacts.length > 0) {
        const artSummary = m.artifacts
          .map((a) => `[Generated ${a.kind || "file"}: ${a.fileName}${a.prompt ? ` (prompt: ${a.prompt})` : ""}]`)
          .join("\n");
        textSegments.push(artSummary);
      }
      if (textSegments.length > 0) {
        contents.push({ role: "model", parts: [{ text: textSegments.join("\n\n") }] });
      }
    }
  }

  return { contents, latestUserImages };
}

async function executeToolCall(call, latestUserImages) {
  const name = call?.name;
  const args = call?.args || {};

  if (name === "generate_image") {
    const { generateGeminiImage } = await import("@/lib/imageGen");
    const artifact = await generateGeminiImage({
      prompt: args.prompt,
      aspectRatio: args.aspectRatio || "1:1",
      referenceImages: latestUserImages,
    });
    return {
      artifact,
      toolResponse: {
        ok: true,
        fileName: artifact.fileName,
        aspectRatio: artifact.aspectRatio,
        modelUsed: artifact.modelUsed,
        caption: artifact.caption || "Image generated successfully and displayed to the user.",
      },
    };
  }

  const docs = await import("@/lib/docGenerators");

  if (name === "generate_excel") {
    const artifact = await docs.generateExcelWorkbook(args);
    return {
      artifact,
      toolResponse: {
        ok: true,
        fileName: artifact.fileName,
        meta: artifact.meta,
        message: "Excel workbook created and displayed for download & preview.",
      },
    };
  }

  if (name === "generate_word_doc") {
    const artifact = await docs.generateWordDocument(args);
    return {
      artifact,
      toolResponse: {
        ok: true,
        fileName: artifact.fileName,
        meta: artifact.meta,
        message: "Word document created and displayed for download & preview.",
      },
    };
  }

  if (name === "generate_powerpoint") {
    const artifact = await docs.generatePowerPointDeck(args);
    return {
      artifact,
      toolResponse: {
        ok: true,
        fileName: artifact.fileName,
        meta: artifact.meta,
        message: "PowerPoint deck created and displayed for download & slide preview.",
      },
    };
  }

  if (name === "generate_pdf") {
    const artifact = await docs.generatePdfDocument(args);
    return {
      artifact,
      toolResponse: {
        ok: true,
        fileName: artifact.fileName,
        meta: artifact.meta,
        message: "PDF document created and displayed for download & preview.",
      },
    };
  }

  if (name === "generate_file") {
    const artifact = docs.generateGenericFile(args);
    return {
      artifact,
      toolResponse: {
        ok: true,
        fileName: artifact.fileName,
        meta: artifact.meta,
        message: "File created and displayed for download & preview.",
      },
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

export async function POST(request) {
  try {
    const { messages, persona, custom } = await request.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "Please send a message." }, { status: 400 });
    }

    const { contents, latestUserImages } = buildHistory(messages);
    if (contents.length === 0) {
      return NextResponse.json({ error: "Please send a message or attachment." }, { status: 400 });
    }

    const p = PERSONAS.find((x) => x.id === persona);
    let system = BASE;
    if (p?.prompt) system += "\n\nPersona: " + p.prompt;
    if (typeof custom === "string" && custom.trim()) {
      system += "\n\nThe user's custom instructions (follow them):\n" + custom.trim().slice(0, 800);
    }

    const gemini = getGemini();
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const encoder = new TextEncoder();

    const readable = new ReadableStream({
      async start(controller) {
        const emit = (obj) => {
          controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
        };

        try {
          const workingContents = [...contents];
          const MAX_ROUNDS = 4;

          for (let round = 0; round < MAX_ROUNDS; round++) {
            const stream = await gemini.models.generateContentStream({
              model,
              contents: workingContents,
              config: {
                systemInstruction: system,
                tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
              },
            });

            const collectedModelParts = [];
            const functionCalls = [];

            for await (const chunk of stream) {
              const parts = chunk?.candidates?.[0]?.content?.parts || [];
              for (const part of parts) {
                if (part.functionCall) {
                  collectedModelParts.push(part);
                  functionCalls.push(part.functionCall);
                } else if (typeof part.text === "string" && part.text.length > 0 && !part.thought) {
                  collectedModelParts.push(part);
                  emit({ type: "text", text: part.text });
                } else if (part.thoughtSignature || part.thought) {
                  collectedModelParts.push(part);
                }
              }
            }

            if (functionCalls.length === 0) {
              break;
            }

            // Notify UI of active tools
            const firstTask = buildTaskPayload(functionCalls[0]);
            emit({
              type: "status",
              status: functionCalls.length > 1 ? `Creating ${functionCalls.length} items…` : firstTask.label,
              task: firstTask,
            });

            const fnResponseParts = [];
            for (const call of functionCalls) {
              try {
                const task = buildTaskPayload(call);
                emit({
                  type: "status",
                  status: task.label,
                  task,
                });
                const { artifact, toolResponse } = await executeToolCall(call, latestUserImages);
                emit({ type: "artifact", artifact });
                fnResponseParts.push({
                  functionResponse: {
                    name: call.name,
                    id: call.id,
                    response: toolResponse,
                  },
                });
              } catch (toolErr) {
                console.error(`Tool ${call.name} failed:`, toolErr);
                fnResponseParts.push({
                  functionResponse: {
                    name: call.name,
                    id: call.id,
                    response: { ok: false, error: toolErr.message || "Tool execution failed." },
                  },
                });
              }
            }

            emit({ type: "status", status: "", task: null });
            workingContents.push({ role: "model", parts: collectedModelParts });
            workingContents.push({ role: "user", parts: fnResponseParts });
          }
        } catch (err) {
          console.error("Stream error:", err);
          emit({ type: "error", error: err.message || "Stream failed." });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (error) {
    console.error("Gemini API error:", error);
    return NextResponse.json({ error: error.message || "Gemini request failed." }, { status: 500 });
  }
}

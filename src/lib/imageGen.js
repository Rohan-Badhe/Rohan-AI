import { getGemini } from "./gemini.js";

const DEFAULT_IMAGE_MODELS = [
  process.env.GEMINI_IMAGE_MODEL,
  "gemini-3.1-flash-lite-image",
  "gemini-3.1-flash-image",
  "gemini-2.5-flash-image",
  "gemini-3-pro-image",
  "gemini-nano-banana-2.1",
  "gemini-nano-banana-3",
].filter(Boolean);

const ASPECT_DIMENSIONS = {
  "1:1": { w: 1024, h: 1024 },
  "16:9": { w: 1280, h: 720 },
  "9:16": { w: 720, h: 1280 },
  "4:3": { w: 1024, h: 768 },
  "3:4": { w: 768, h: 1024 },
  "3:2": { w: 1200, h: 800 },
  "2:3": { w: 800, h: 1200 },
};

function slugName(prompt, ext = ".png") {
  const words = String(prompt || "generated-image")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${words || "rohan-image"}${ext}`;
}

async function generateFallbackImage({ prompt, aspectRatio }) {
  const dims = ASPECT_DIMENSIONS[aspectRatio] || ASPECT_DIMENSIONS["1:1"];
  const seed = Math.floor(Math.random() * 1000000);
  const encoded = encodeURIComponent(prompt);
  const urls = [
    `https://image.pollinations.ai/prompt/${encoded}?width=${dims.w}&height=${dims.h}&nologo=true&seed=${seed}&model=flux`,
    `https://image.pollinations.ai/prompt/${encoded}?width=${dims.w}&height=${dims.h}&nologo=true&seed=${seed}`,
  ];

  let lastErr = null;
  for (const url of urls) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 35000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);

      if (!res.ok) {
        lastErr = new Error(`Fallback image service returned HTTP ${res.status}`);
        continue;
      }

      const contentType = res.headers.get("content-type") || "image/jpeg";
      if (!contentType.startsWith("image/")) {
        lastErr = new Error(`Unexpected response type: ${contentType}`);
        continue;
      }

      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1000) {
        lastErr = new Error("Fallback image response was empty.");
        continue;
      }

      const ext = contentType.includes("png") ? ".png" : contentType.includes("webp") ? ".webp" : ".jpg";
      return {
        kind: "image",
        fileName: slugName(prompt, ext),
        mimeType: contentType.split(";")[0],
        base64: buf.toString("base64"),
        prompt,
        aspectRatio,
        modelUsed: "flux-free-fallback",
        caption: "Generated via free fallback image engine (Gemini image quota on this API key is currently 0 on Free Tier).",
      };
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr || new Error("Fallback image generation failed.");
}

/**
 * Generates (or edits) an image using Gemini native image generation models,
 * with automatic fallback to a free text-to-image engine if Gemini Free Tier
 * image quota is 0 or unavailable.
 */
export async function generateGeminiImage({
  prompt,
  aspectRatio = "1:1",
  referenceImages = [],
}) {
  const cleanPrompt = String(prompt || "").trim();
  if (!cleanPrompt) throw new Error("Image prompt is required.");

  const ratio = ASPECT_DIMENSIONS[aspectRatio] ? aspectRatio : "1:1";
  const parts = [];

  for (const img of referenceImages.slice(0, 3)) {
    if (img?.data && img?.mimeType) {
      parts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: img.data,
        },
      });
    }
  }
  parts.push({ text: cleanPrompt });

  let lastError = null;
  let freeTierZeroCount = 0;
  const gemini = getGemini();

  for (const model of DEFAULT_IMAGE_MODELS) {
    try {
      const config = {
        responseModalities: ["TEXT", "IMAGE"],
      };
      if (ratio !== "1:1") {
        config.imageConfig = { aspectRatio: ratio };
      }

      const response = await gemini.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config,
      });

      const candidates = response?.candidates || [];
      let imagePart = null;
      const textNotes = [];

      for (const cand of candidates) {
        for (const p of cand?.content?.parts || []) {
          if (p.inlineData?.data && !imagePart) {
            imagePart = p.inlineData;
          } else if (p.text) {
            textNotes.push(p.text);
          }
        }
      }

      if (imagePart?.data) {
        const mimeType = imagePart.mimeType || "image/png";
        const ext = mimeType.includes("jpeg") ? ".jpg" : mimeType.includes("webp") ? ".webp" : ".png";
        return {
          kind: "image",
          fileName: slugName(cleanPrompt, ext),
          mimeType,
          base64: imagePart.data,
          prompt: cleanPrompt,
          aspectRatio: ratio,
          modelUsed: model,
          caption: textNotes.join(" ").trim(),
        };
      }

      lastError = new Error(`Model ${model} returned no image data.`);
    } catch (err) {
      lastError = err;
      const msg = String(err?.message || "");
      if (msg.includes("API_KEY_INVALID") || msg.includes("API key not valid")) {
        throw err;
      }
      // If Gemini Free Tier has limit: 0 for image models, stop looping across 6+ models after 2 hits
      if (msg.includes("limit: 0") || msg.includes("FreeTier")) {
        freeTierZeroCount += 1;
        if (freeTierZeroCount >= 2) break;
      }
    }
  }

  // Fallback to free text-to-image generation when Gemini image quota is exhausted / unavailable
  if (referenceImages.length === 0) {
    return await generateFallbackImage({ prompt: cleanPrompt, aspectRatio: ratio });
  }

  // If user attached a reference image and Gemini image quota is 0, still try fallback with prompt
  try {
    const fallback = await generateFallbackImage({ prompt: cleanPrompt, aspectRatio: ratio });
    fallback.caption = "Generated a fresh image from your prompt (direct image-to-image editing requires paid Gemini image quota).";
    return fallback;
  } catch {
    throw lastError || new Error("Image generation failed on all configured models.");
  }
}

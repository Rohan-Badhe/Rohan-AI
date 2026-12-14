import { NextResponse } from "next/server";
import { parseUploadedFile } from "@/lib/docParsers";

export const maxDuration = 60;
const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: `File "${file.name}" is too large (max 20 MB).` },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = file.type || "application/octet-stream";

    const parsed = await parseUploadedFile({
      name: file.name,
      mimeType,
      buffer,
    });

    const payload = {
      name: file.name,
      size: file.size,
      mimeType: parsed.mimeType || mimeType,
      mode: parsed.mode,
      meta: parsed.meta,
    };

    if (parsed.mode === "inline") {
      payload.data = buffer.toString("base64");
    } else {
      payload.extractedText = parsed.extractedText || "";
    }

    return NextResponse.json(payload);
  } catch (error) {
    console.error("File parse error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to read uploaded file." },
      { status: 400 }
    );
  }
}

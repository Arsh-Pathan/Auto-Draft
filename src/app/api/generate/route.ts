import { NextResponse } from "next/server";
import { generateStructuredDocument, type EngineImageInput } from "@/backend/engine";
import { processImage } from "@/services/imagePipeline";
import { TEMPLATE_REGISTRY, type DocType } from "@/lib/constants";
import type { AnyDocumentData } from "@/lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type GenerateRequestBody = {
  docType: DocType;
  notes?: string;
  formValues?: Record<string, unknown>;
  currentData?: AnyDocumentData;
  instruction?: string;
  previousInteractionId?: string;
  photoCaptions?: string[];
  apiKey?: string;
  apiKeys?: string[];
};

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let body: GenerateRequestBody;
    let images: EngineImageInput[] = [];

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      const raw = fd.get("payload");
      if (typeof raw !== "string") {
        return NextResponse.json({ ok: false, error: "Missing payload field" }, { status: 400 });
      }
      body = JSON.parse(raw) as GenerateRequestBody;
      const files = fd.getAll("photos").filter((v): v is File => v instanceof File);
      if (files.length > 0) {
        const processed = await Promise.all(files.map(processImage));
        images = processed.map((p, i) => ({
          mimeType: p.mime,
          base64: p.buffer.toString("base64"),
          caption: body.photoCaptions?.[i] || "",
        }));
      }
    } else {
      body = (await req.json()) as GenerateRequestBody;
    }

    if (!body.docType || !(body.docType in TEMPLATE_REGISTRY)) {
      return NextResponse.json(
        { ok: false, error: `Invalid docType: ${String(body.docType)}` },
        { status: 400 }
      );
    }

    const result = await generateStructuredDocument({
      docType: body.docType,
      notes: body.notes || "",
      formValues: body.formValues,
      currentData: body.currentData,
      instruction: body.instruction,
      previousInteractionId: body.previousInteractionId,
      images,
      apiKey: body.apiKey,
      apiKeys: body.apiKeys,
    });

    return NextResponse.json({
      ok: true,
      data: result.data,
      interactionId: result.interactionId,
      modelUsed: result.modelUsed,
      retriedValidation: result.retriedValidation,
      apiKeyIndexUsed: result.apiKeyIndexUsed,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown generation error";
    const status = message.includes("QUOTA_EXCEEDED") ? 429 : 500;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}

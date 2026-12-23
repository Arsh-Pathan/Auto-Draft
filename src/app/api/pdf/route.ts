import { NextResponse } from "next/server";
import { renderDocumentHtml } from "@/templates/document.html";
import { htmlToPdf } from "@/backend/pdf";
import { processImage } from "@/services/imagePipeline";
import { buildExportFilename, rfc5987 } from "@/lib/utils";
import type { DocumentPayload } from "@/lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const fd = await req.formData();
    const raw = fd.get("payload");
    if (typeof raw !== "string") {
      return NextResponse.json({ ok: false, error: "Missing payload" }, { status: 400 });
    }
    const payload = JSON.parse(raw) as DocumentPayload;

    const files = fd.getAll("photos").filter((v): v is File => v instanceof File);
    if (files.length > 0 && payload.photos) {
      const processed = await Promise.all(files.map(processImage));
      payload.photos = payload.photos.map((p, i) => ({
        ...p,
        dataUrl: processed[i]?.dataUrl || p.dataUrl,
      }));
    }

    const html = renderDocumentHtml(payload, {
      assetBaseUrl: `${new URL(req.url).origin}/`,
    });
    const pdf = await htmlToPdf(html);

    const filename = buildExportFilename(
      payload.docType,
      "pdf",
      payload.data?.filename,
      payload.header?.date
    );

    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${rfc5987(filename)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "PDF generation failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

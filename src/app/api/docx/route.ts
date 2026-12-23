import { NextResponse } from "next/server";
import { buildDocx } from "@/backend/docx";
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
    const processed = files.length > 0 ? await Promise.all(files.map(processImage)) : [];

    const buffer = await buildDocx(payload, processed);
    const filename = buildExportFilename(
      payload.docType,
      "docx",
      payload.data?.filename,
      payload.header?.date
    );

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${rfc5987(filename)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "DOCX generation failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

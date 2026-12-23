import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { TEMPLATE_REGISTRY, type DocType } from "@/lib/constants";
import { rfc5987 } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ docType: string }> }
) {
  const { docType } = await context.params;
  if (!docType || !(docType in TEMPLATE_REGISTRY)) {
    return NextResponse.json({ ok: false, error: "Template not found" }, { status: 404 });
  }

  const tpl = TEMPLATE_REGISTRY[docType as DocType];
  const filePath = join(process.cwd(), "templates", tpl.templateFile);

  try {
    const buffer = await readFile(filePath);
    const filename = tpl.templateFile;
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${rfc5987(filename)}`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Template file could not be read" },
      { status: 500 }
    );
  }
}

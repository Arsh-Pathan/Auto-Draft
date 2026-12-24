import { NextResponse } from "next/server";
import { loadArtifact } from "@/lib/mcpStore";
import { rfc5987 } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const loaded = await loadArtifact(id);

  if (!loaded) {
    return NextResponse.json(
      { ok: false, error: "File not found or expired (files are kept for 2 hours)." },
      { status: 404 }
    );
  }

  return new NextResponse(new Uint8Array(loaded.buffer), {
    headers: {
      "Content-Type": loaded.meta.mimeType,
      "Content-Disposition": `attachment; filename="${loaded.meta.filename}"; filename*=UTF-8''${rfc5987(loaded.meta.filename)}`,
      "Cache-Control": "no-store",
    },
  });
}

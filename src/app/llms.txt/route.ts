import { llmsTxtResponse } from "@/lib/llmsTxt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return llmsTxtResponse(req);
}

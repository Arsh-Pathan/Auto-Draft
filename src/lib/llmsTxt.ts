import {
  CLUB_DISPLAY_NAME,
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_SEMESTER,
  DEFAULT_SIGNATORIES,
  TEMPLATE_LIST,
} from "@/lib/constants";

export function resolveRequestOrigin(req: Request): string {
  const url = new URL(req.url);
  const proto =
    req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  const host =
    req.headers.get("x-forwarded-host") || req.headers.get("host") || url.host;
  return `${proto}://${host}`;
}

export function buildLlmsTxt(origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  const mcpUrl = `${cleanOrigin}/api/mcp`;
  const templateLines = TEMPLATE_LIST.map(
    (t) =>
      `- \`${t.id}\` — **${t.label}** (${t.mastheadLabel}): ${t.description} Raw blank DOCX: ${cleanOrigin}/api/templates/${t.id}`
  ).join("\n");

  return `# AutoDraft — ${CLUB_DISPLAY_NAME}, Dhole Patil College of Engineering

> Official document generator and **zero-API-key MCP server** for generating print-ready DOCX and PDF files using all ${TEMPLATE_LIST.length} official DPCOE ${CLUB_DISPLAY_NAME} templates. No Gemini or third-party API key is required — you (the AI agent) fill out the structured JSON directly from the user's chat and call \`render_document\`.

## Quick Links

- Portal Homepage: ${cleanOrigin}
- MCP Endpoint (Streamable HTTP): ${mcpUrl}
- Agent Guide (this file): ${cleanOrigin}/llms.txt
- Alternate Alias: ${cleanOrigin}/llm.txt

## Connect via MCP (Streamable HTTP)

Add this entry to your MCP client config (Antigravity, Cursor, Windsurf, Claude, etc.):

\`\`\`json
{
  "mcpServers": {
    "autodraft": {
      "url": "${mcpUrl}"
    }
  }
}
\`\`\`

Protocol: Streamable HTTP (JSON-RPC 2.0 POST, \`protocolVersion: "2025-03-26"\`, CORS enabled, no auth or API key required).

## Direct HTTP JSON-RPC 2.0 Usage (No MCP Client Needed)

Any agent with HTTP access can call \`POST ${mcpUrl}\` directly with \`Content-Type: application/json\`.

1. List templates:
\`\`\`json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": { "name": "list_templates", "arguments": {} }
}
\`\`\`

2. Fetch JSON Schema & defaults for a template:
\`\`\`json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "get_template_schema",
    "arguments": { "docType": "report" }
  }
}
\`\`\`

3. Render a DOCX or PDF (returns a direct \`downloadUrl\` valid for 2 hours):
\`\`\`json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "render_document",
    "arguments": {
      "docType": "notice",
      "format": "docx",
      "header": {
        "academicYear": "${DEFAULT_ACADEMIC_YEAR}",
        "semester": "${DEFAULT_SEMESTER}",
        "date": "2026-12-24"
      },
      "data": {
        "subject": "AI & ML Club Meeting",
        "audience": "All Club Members",
        "bodyParagraphs": ["Notice paragraph here."]
      }
    }
  }
}
\`\`\`

## MCP Tools Reference

- \`list_templates\` — Returns all ${TEMPLATE_LIST.length} official template IDs, descriptions, and raw blank DOCX URLs.
- \`get_template_schema\` — Input: \`{ "docType": "<id>" }\`. Returns the JSON Schema, \`defaultData\`, \`defaultHeader\`, and \`defaultSignatories\`.
- \`render_document\` — Input: \`{ "docType": "<id>", "format": "docx" | "pdf", "data": { ... }, "header"?: { academicYear, semester, date }, "signatories"?: { advisorName, sdpHeadName, principalName, technicalLeadName } }\`. Returns \`{ ok, docType, downloadUrl, filename, format, bytes, expiresIn }\`.

## Official Templates (${TEMPLATE_LIST.length})

${templateLines}

## Agent Workflow & Guidelines

1. Call \`list_templates\` if unsure which template fits the user's request.
2. Always call \`get_template_schema\` for the chosen \`docType\` before building \`data\`.
3. Fill only relevant fields from the user's notes — **not all fields are compulsory**; omitted fields are safely defaulted/blank.
4. **Never fabricate facts** (dates, budgets, receipts, attendance counts, URLs, or metrics). If a required detail is missing from the user's notes, explicitly write \`[MISSING: <what is needed> — please add manually]\`.
5. Call \`render_document\` with \`format: "docx"\` (native official Word template injection with exact fonts, spacing, vertical tables, and bottom-pinned signatures) or \`format: "pdf"\`.
6. Share the returned \`downloadUrl\` (valid for **2 hours**) directly with the user.

## Institution Defaults

- Academic Year: \`${DEFAULT_ACADEMIC_YEAR}\`
- Semester: \`${DEFAULT_SEMESTER}\`
- Technical Lead: \`${DEFAULT_SIGNATORIES.technicalLeadName}\`
- Club Advisor: \`${DEFAULT_SIGNATORIES.advisorName}\`
- SDP Head: \`${DEFAULT_SIGNATORIES.sdpHeadName}\`
- Principal: \`${DEFAULT_SIGNATORIES.principalName}\`
`;
}

export function llmsTxtResponse(req: Request) {
  const origin = resolveRequestOrigin(req);
  const body = buildLlmsTxt(origin);
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=300",
    },
  });
}

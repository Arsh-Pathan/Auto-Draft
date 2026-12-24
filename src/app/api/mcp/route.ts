import { NextResponse } from "next/server";
import {
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_SEMESTER,
  DEFAULT_SIGNATORIES,
  TEMPLATE_LIST,
  TEMPLATE_REGISTRY,
  type DocType,
} from "@/lib/constants";
import { getDefaultDocumentData } from "@/lib/defaults";
import {
  DOC_SCHEMAS,
  getGeminiJsonSchema,
  type DocumentPayload,
} from "@/lib/schemas";
import { buildDocx } from "@/backend/docx";
import { htmlToPdf } from "@/backend/pdf";
import { renderDocumentHtml } from "@/templates/document.html";
import { generateStructuredDocument } from "@/backend/engine";
import { saveArtifact } from "@/lib/mcpStore";
import { buildExportFilename, isoToday } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MCP_PROTOCOL_VERSION = "2025-03-26";
const SERVER_INFO = {
  name: "autodraft-dpcoe-mcp",
  version: "1.0.0",
};

const DOC_TYPE_ENUM = TEMPLATE_LIST.map((t) => t.id);

const MCP_TOOLS = [
  {
    name: "list_templates",
    description:
      "List all 7 official DPCOE AI & ML Club document templates (report, application, budget_utilization, closing_meeting, feedback_form, notice, project_proposal) with descriptions and raw DOCX download URLs.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "get_template_schema",
    description:
      "Return the exact JSON Schema and default blank data for a specific template so an AI agent can construct a valid document directly without calling Gemini.",
    inputSchema: {
      type: "object",
      properties: {
        docType: {
          type: "string",
          enum: DOC_TYPE_ENUM,
          description: "Template ID to inspect",
        },
      },
      required: ["docType"],
      additionalProperties: false,
    },
  },
  {
    name: "render_document",
    description:
      "Validate structured document JSON against the official template schema, generate a print-ready DOCX or PDF file, and return a direct download URL (valid for 2 hours). Use this when you (the AI agent) have already filled out the document fields from chat context.",
    inputSchema: {
      type: "object",
      properties: {
        docType: {
          type: "string",
          enum: DOC_TYPE_ENUM,
          description: "Official template ID",
        },
        format: {
          type: "string",
          enum: ["docx", "pdf"],
          default: "docx",
          description: "Output file format (docx or pdf)",
        },
        data: {
          type: "object",
          description: "Structured document payload matching get_template_schema for docType",
        },
        header: {
          type: "object",
          properties: {
            academicYear: { type: "string" },
            semester: { type: "string" },
            date: { type: "string" },
          },
          additionalProperties: false,
        },
        signatories: {
          type: "object",
          properties: {
            advisorName: { type: "string" },
            sdpHeadName: { type: "string" },
            principalName: { type: "string" },
            technicalLeadName: { type: "string" },
          },
          additionalProperties: false,
        },
      },
      required: ["docType", "data"],
      additionalProperties: false,
    },
  },
  {
    name: "generate_document_from_notes",
    description:
      "Pass raw chat notes directly to AutoDraft's Gemini engine to auto-extract fields, validate against the official template schema, generate a DOCX or PDF, and return both the structured JSON and a direct download URL (valid for 2 hours).",
    inputSchema: {
      type: "object",
      properties: {
        docType: {
          type: "string",
          enum: DOC_TYPE_ENUM,
          description: "Official template ID",
        },
        notes: {
          type: "string",
          description: "Raw text, WhatsApp message, meeting summary, or event details from chat",
        },
        instruction: {
          type: "string",
          description: "Optional formatting or tone instruction",
        },
        format: {
          type: "string",
          enum: ["docx", "pdf"],
          default: "docx",
          description: "Output file format (docx or pdf)",
        },
        date: {
          type: "string",
          description: "Optional masthead date (YYYY-MM-DD)",
        },
        apiKey: {
          type: "string",
          description: "Optional Gemini API key override (uses server key if omitted)",
        },
      },
      required: ["docType", "notes"],
      additionalProperties: false,
    },
  },
];

function corsHeaders(): HeadersInit {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Session-Id",
  };
}

function jsonRpcOk(id: unknown, result: unknown) {
  return NextResponse.json(
    { jsonrpc: "2.0", id: id ?? null, result },
    { headers: corsHeaders() }
  );
}

function jsonRpcErr(id: unknown, code: number, message: string) {
  return NextResponse.json(
    { jsonrpc: "2.0", id: id ?? null, error: { code, message } },
    { status: code === -32700 ? 400 : 200, headers: corsHeaders() }
  );
}

function toolText(obj: unknown, isError = false) {
  return {
    content: [{ type: "text", text: JSON.stringify(obj, null, 2) }],
    isError,
  };
}

function getOrigin(req: Request): string {
  const url = new URL(req.url);
  const proto = req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || url.host;
  return `${proto}://${host}`;
}

async function renderAndStore(
  payload: DocumentPayload,
  format: "docx" | "pdf",
  origin: string
) {
  const filename = buildExportFilename(
    payload.docType,
    format,
    payload.data?.filename,
    payload.header?.date
  );

  let buffer: Buffer;
  let mimeType: string;

  if (format === "pdf") {
    const html = renderDocumentHtml(payload, { assetBaseUrl: `${origin}/` });
    buffer = await htmlToPdf(html);
    mimeType = "application/pdf";
  } else {
    buffer = await buildDocx(payload, []);
    mimeType =
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }

  const stored = await saveArtifact(buffer, filename, mimeType);
  return {
    downloadUrl: `${origin}/api/mcp/files/${stored.id}`,
    filename: stored.filename,
    format,
    bytes: stored.size,
    expiresIn: "2 hours",
  };
}

async function handleToolCall(
  name: string,
  args: Record<string, unknown>,
  origin: string
) {
  if (name === "list_templates") {
    return toolText({
      templates: TEMPLATE_LIST.map((t) => ({
        id: t.id,
        label: t.label,
        mastheadLabel: t.mastheadLabel,
        description: t.description,
        rawDocxDownloadUrl: `${origin}/api/templates/${t.id}`,
      })),
    });
  }

  if (name === "get_template_schema") {
    const docType = String(args.docType || "") as DocType;
    if (!(docType in TEMPLATE_REGISTRY)) {
      return toolText({ error: `Invalid docType: ${docType}` }, true);
    }
    return toolText({
      docType,
      label: TEMPLATE_REGISTRY[docType].label,
      jsonSchema: getGeminiJsonSchema(docType),
      defaultData: getDefaultDocumentData(docType),
      defaultHeader: {
        academicYear: DEFAULT_ACADEMIC_YEAR,
        semester: DEFAULT_SEMESTER,
        date: isoToday(),
      },
      defaultSignatories: {
        advisorName: DEFAULT_SIGNATORIES.advisorName,
        sdpHeadName: DEFAULT_SIGNATORIES.sdpHeadName,
        principalName: DEFAULT_SIGNATORIES.principalName,
        technicalLeadName: DEFAULT_SIGNATORIES.technicalLeadName,
      },
    });
  }

  if (name === "render_document") {
    const docType = String(args.docType || "") as DocType;
    if (!(docType in TEMPLATE_REGISTRY)) {
      return toolText({ error: `Invalid docType: ${docType}` }, true);
    }
    const format: "docx" | "pdf" = args.format === "pdf" ? "pdf" : "docx";
    const parsed = DOC_SCHEMAS[docType].safeParse(args.data);
    if (!parsed.success) {
      return toolText(
        {
          error: "Document data failed schema validation",
          issues: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
        true
      );
    }

    const headerIn = (args.header || {}) as Partial<DocumentPayload["header"]>;
    const sigIn = (args.signatories || {}) as Partial<DocumentPayload["signatories"]>;

    const payload: DocumentPayload = {
      docType,
      header: {
        academicYear: headerIn.academicYear || DEFAULT_ACADEMIC_YEAR,
        semester: headerIn.semester || DEFAULT_SEMESTER,
        date: headerIn.date || isoToday(),
      },
      signatories: {
        advisorName: sigIn.advisorName || DEFAULT_SIGNATORIES.advisorName,
        sdpHeadName: sigIn.sdpHeadName || DEFAULT_SIGNATORIES.sdpHeadName,
        principalName: sigIn.principalName || DEFAULT_SIGNATORIES.principalName,
        technicalLeadName: sigIn.technicalLeadName || DEFAULT_SIGNATORIES.technicalLeadName,
      },
      data: parsed.data,
      photos: [],
    };

    const file = await renderAndStore(payload, format, origin);
    return toolText({ ok: true, docType, ...file });
  }

  if (name === "generate_document_from_notes") {
    const docType = String(args.docType || "") as DocType;
    if (!(docType in TEMPLATE_REGISTRY)) {
      return toolText({ error: `Invalid docType: ${docType}` }, true);
    }
    const notes = String(args.notes || "").trim();
    if (!notes) {
      return toolText({ error: "notes is required" }, true);
    }
    const format: "docx" | "pdf" = args.format === "pdf" ? "pdf" : "docx";
    const date = typeof args.date === "string" && args.date.trim() ? args.date.trim() : isoToday();

    const gen = await generateStructuredDocument({
      docType,
      notes,
      instruction: typeof args.instruction === "string" ? args.instruction : undefined,
      apiKey: typeof args.apiKey === "string" ? args.apiKey : undefined,
    });

    const payload: DocumentPayload = {
      docType,
      header: {
        academicYear: DEFAULT_ACADEMIC_YEAR,
        semester: DEFAULT_SEMESTER,
        date,
      },
      signatories: {
        advisorName: DEFAULT_SIGNATORIES.advisorName,
        sdpHeadName: DEFAULT_SIGNATORIES.sdpHeadName,
        principalName: DEFAULT_SIGNATORIES.principalName,
        technicalLeadName: DEFAULT_SIGNATORIES.technicalLeadName,
      },
      data: gen.data,
      photos: [],
    };

    const file = await renderAndStore(payload, format, origin);
    return toolText({
      ok: true,
      docType,
      modelUsed: gen.modelUsed,
      ...file,
      data: gen.data,
    });
  }

  return toolText({ error: `Unknown tool: ${name}` }, true);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function GET(req: Request) {
  const origin = getOrigin(req);
  return NextResponse.json(
    {
      name: SERVER_INFO.name,
      version: SERVER_INFO.version,
      protocolVersion: MCP_PROTOCOL_VERSION,
      endpoint: `${origin}/api/mcp`,
      transport: "streamable-http (JSON-RPC 2.0 POST)",
      tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
    },
    { headers: corsHeaders() }
  );
}

export async function POST(req: Request) {
  let body: { jsonrpc?: string; id?: unknown; method?: string; params?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return jsonRpcErr(null, -32700, "Parse error: invalid JSON");
  }

  const { id, method, params } = body || {};

  if (!method || typeof method !== "string") {
    return jsonRpcErr(id, -32600, "Invalid Request: missing method");
  }

  try {
    if (method === "initialize") {
      return jsonRpcOk(id, {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      });
    }

    if (method === "notifications/initialized" || method.startsWith("notifications/")) {
      return new NextResponse(null, { status: 202, headers: corsHeaders() });
    }

    if (method === "ping") {
      return jsonRpcOk(id, {});
    }

    if (method === "tools/list") {
      return jsonRpcOk(id, { tools: MCP_TOOLS });
    }

    if (method === "tools/call") {
      const toolName = String(params?.name || "");
      const toolArgs = (params?.arguments || {}) as Record<string, unknown>;
      const result = await handleToolCall(toolName, toolArgs, getOrigin(req));
      return jsonRpcOk(id, result);
    }

    return jsonRpcErr(id, -32601, `Method not found: ${method}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal MCP error";
    return jsonRpcOk(id, toolText({ ok: false, error: message }, true));
  }
}

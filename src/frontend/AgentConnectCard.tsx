"use client";
import React, { useEffect, useMemo, useState } from "react";
import {
  Bot,
  Check,
  Copy,
  ExternalLink,
  PlugZap,
  Sparkles,
} from "lucide-react";
import { TEMPLATE_LIST, TEMPLATE_REGISTRY, type DocType } from "@/lib/constants";

const FALLBACK_ORIGIN = "https://auto-draft.code-host.online";

type TabId = "prompt" | "mcp";
type TemplateChoice = "any" | DocType;

function CopyButton({
  value,
  label = "Copy",
  variant = "primary",
}: {
  value: string;
  label?: string;
  variant?: "primary" | "secondary";
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const cls =
    variant === "primary"
      ? copied
        ? "bg-emerald-600 text-white"
        : "bg-slate-900 hover:bg-slate-800 text-white"
      : copied
        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700";

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors shrink-0 ${
        variant === "secondary" ? "border " : ""
      }${cls}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" />
          Copied!
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          {label}
        </>
      )}
    </button>
  );
}

export function AgentConnectCard() {
  const [origin, setOrigin] = useState(FALLBACK_ORIGIN);
  const [tab, setTab] = useState<TabId>("prompt");
  const [selected, setSelected] = useState<TemplateChoice>("any");

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const llmsUrl = `${origin}/llms.txt`;
  const mcpUrl = `${origin}/api/mcp`;

  const mcpJson = useMemo(
    () =>
      JSON.stringify(
        {
          mcpServers: {
            autodraft: {
              url: mcpUrl,
            },
          },
        },
        null,
        2
      ),
    [mcpUrl]
  );

  const agentPrompt = useMemo(() => {
    const docInstruction =
      selected === "any"
        ? "Pick the best matching official template using list_templates."
        : `Use the official "${selected}" template (${TEMPLATE_REGISTRY[selected].label}).`;

    return `Read ${llmsUrl} to understand how to use the AutoDraft MCP server at ${mcpUrl} (no API key required).

Then generate an official DPCOE AI & ML Club document from my notes below:
1. ${docInstruction}
2. Call get_template_schema for that docType before filling out the fields.
3. Do NOT fabricate missing facts — mark anything missing as [MISSING: <what is needed> — please add manually].
4. Call render_document with format "docx" (and "pdf" if needed) and share the download link.

My notes:
[Paste your event, meeting, notice, or project details here]`;
  }, [llmsUrl, mcpUrl, selected]);

  return (
    <section
      id="ai-agent"
      className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden"
    >
      {/* Header Row */}
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="h-10 w-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Bot className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[16px] font-semibold text-slate-900">
                Use AutoDraft with Any AI Agent
              </h2>
              <span className="inline-flex items-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                No API Key Needed
              </span>
            </div>
            <p className="text-[13px] text-slate-600 leading-relaxed">
              Copy a ready-made prompt for your chat agent, or connect the hosted MCP server directly using{" "}
              <a
                href="/llms.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-blue-700 hover:underline"
              >
                /llms.txt
              </a>
              .
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start sm:self-center shrink-0">
          <button
            type="button"
            onClick={() => setTab("prompt")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === "prompt"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Agent Prompt
          </button>
          <button
            type="button"
            onClick={() => setTab("mcp")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === "mcp"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <PlugZap className="h-3.5 w-3.5" />
            MCP Setup
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6">
        {tab === "prompt" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelected("any")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  selected === "any"
                    ? "bg-blue-700 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                }`}
              >
                Any Document
              </button>
              {TEMPLATE_LIST.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelected(tpl.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    selected === tpl.id
                      ? "bg-blue-700 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <div className="relative rounded-xl border border-slate-200 bg-slate-50/80 overflow-hidden">
              <pre className="p-4 pr-4 sm:pr-32 text-xs sm:text-[13px] font-mono text-slate-800 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                {agentPrompt}
              </pre>
              <div className="px-4 pb-3 sm:p-0 sm:absolute sm:top-3 sm:right-3 flex justify-end">
                <CopyButton value={agentPrompt} label="Copy Prompt" />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  MCP Endpoint (Streamable HTTP)
                </p>
                <div className="flex items-center justify-between gap-2">
                  <code className="text-xs font-mono text-slate-900 truncate">
                    {mcpUrl}
                  </code>
                  <CopyButton value={mcpUrl} label="Copy" variant="secondary" />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Agent Guide (llms.txt)
                </p>
                <div className="flex items-center justify-between gap-2">
                  <code className="text-xs font-mono text-slate-900 truncate">
                    {llmsUrl}
                  </code>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <a
                      href="/llms.txt"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-2.5 py-2 text-xs font-semibold transition-colors"
                    >
                      Open
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <CopyButton value={llmsUrl} label="Copy" variant="secondary" />
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/80 overflow-hidden flex flex-col">
              <div className="px-4 py-2.5 border-b border-slate-200/80 flex items-center justify-between gap-2 bg-white">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  mcp_config.json
                </p>
                <CopyButton value={mcpJson} label="Copy JSON" variant="secondary" />
              </div>
              <pre className="p-4 text-xs font-mono text-slate-800 whitespace-pre overflow-x-auto flex-1 leading-relaxed">
                {mcpJson}
              </pre>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

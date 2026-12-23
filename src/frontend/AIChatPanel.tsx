"use client";
import React, { useState, useRef, useEffect } from "react";
import { Sparkles, Send, ChevronDown, ChevronUp, CheckCircle2, AlertCircle } from "lucide-react";
import type { AnyDocumentData } from "@/lib/schemas";
import type { DocType } from "@/lib/constants";

type ChatMsg = {
  id: string;
  role: "user" | "assistant";
  text: string;
  meta?: string;
  isError?: boolean;
};

type Props = {
  docType: DocType;
  data: AnyDocumentData;
  onUpdateData: (next: AnyDocumentData) => void;
  apiKey: string;
  interactionId?: string;
  onInteractionId: (id?: string) => void;
};

export function AIChatPanel({
  docType,
  data,
  onUpdateData,
  apiKey,
  interactionId,
  onInteractionId,
}: Props) {
  const [open, setOpen] = useState(true);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Ask me to refine wording, add speakers/budget items, tighten tone, or update any field using Gemini's structured Interactions API.",
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const prompt = input.trim();
    if (!prompt || busy) return;

    setMessages((prev) => [
      ...prev,
      { id: String(Date.now()), role: "user", text: prompt },
    ]);
    setInput("");
    setBusy(true);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType,
          currentData: data,
          instruction: prompt,
          previousInteractionId: interactionId,
          apiKey: apiKey || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to update document");
      }

      onUpdateData(json.data);
      if (json.interactionId) onInteractionId(json.interactionId);

      const meta = [
        json.modelUsed,
        json.retriedValidation ? "auto-repaired schema" : "schema verified",
      ]
        .filter(Boolean)
        .join(" · ");

      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          role: "assistant",
          text: `Updated your document based on: "${prompt}".`,
          meta,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          role: "assistant",
          text: err instanceof Error ? err.message : "Unknown error",
          isError: true,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-blue-200 bg-white overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-4 py-3 bg-gradient-to-r from-blue-700 to-indigo-700 text-white flex items-center justify-between text-sm font-semibold"
      >
        <span className="flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          AI Refinement Assistant
          {interactionId && (
            <span className="text-[10px] font-medium bg-white/20 px-2 py-0.5 rounded-full">
              Stateful Turn
            </span>
          )}
        </span>
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>

      {open && (
        <div className="p-3.5 space-y-3 bg-slate-50/60">
          <div className="max-h-52 overflow-y-auto space-y-2.5 pr-1 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3 py-2 leading-relaxed ${
                    m.role === "user"
                      ? "bg-blue-600 text-white rounded-br-sm"
                      : m.isError
                      ? "bg-red-50 text-red-700 border border-red-200 rounded-bl-sm"
                      : "bg-white text-slate-800 border border-slate-200 rounded-bl-sm shadow-xs"
                  }`}
                >
                  <div className="flex items-start gap-1.5">
                    {m.isError && <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />}
                    <span>{m.text}</span>
                  </div>
                  {m.meta && (
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-emerald-700 font-medium">
                      <CheckCircle2 className="h-3 w-3" />
                      {m.meta}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="text-[11px] text-blue-700 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 w-fit font-medium">
                Gemini is updating the structured document…
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={handleSend} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Make tone more formal, add 2 objectives, fix budget…"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white px-3.5 py-2 text-xs font-semibold transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

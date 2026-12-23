"use client";
import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Sparkles, ArrowLeft, FileEdit, Loader2, KeyRound, AlertCircle } from "lucide-react";
import { TEMPLATE_LIST, TEMPLATE_REGISTRY, type DocType } from "@/lib/constants";
import { createDefaultPayload } from "@/lib/defaults";
import { ImageDropzone, type LocalPhoto } from "@/frontend/ImageDropzone";
import { isoToday } from "@/lib/utils";

const STORAGE_KEY = "autodraft_v2_payload";
const INTERACTION_KEY = "autodraft_v2_interaction_id";
const API_KEY_STORAGE = "autodraft_gemini_api_key";

function WizardInner() {
  const router = useRouter();
  const params = useSearchParams();
  const paramType = params.get("type") as DocType | null;
  const initialType: DocType =
    paramType && paramType in TEMPLATE_REGISTRY ? paramType : "report";

  const [docType, setDocType] = useState<DocType>(initialType);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(isoToday());
  const [venue, setVenue] = useState("");
  const [notes, setNotes] = useState("");
  const [extraInstruction, setExtraInstruction] = useState("");
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [apiKey, setApiKey] = useState("");
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedKey = localStorage.getItem(API_KEY_STORAGE);
    if (savedKey) setApiKey(savedKey);
  }, []);

  const tpl = TEMPLATE_REGISTRY[docType];

  function handleStartBlank() {
    const payload = createDefaultPayload(docType);
    payload.header.date = date;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    localStorage.removeItem(INTERACTION_KEY);
    router.push(`/editor?type=${docType}`);
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!notes.trim()) {
      setError("Please enter brief notes or details so Gemini can draft accurately.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const fd = new FormData();
      fd.append(
        "payload",
        JSON.stringify({
          docType,
          notes,
          formValues: {
            title: title || undefined,
            date: date || undefined,
            venue: venue || undefined,
          },
          instruction: extraInstruction || undefined,
          photoCaptions: photos.map((p) => p.caption),
          apiKey: apiKey || undefined,
        })
      );
      photos.forEach((p) => fd.append("photos", p.file, p.file.name));

      const res = await fetch("/api/generate", { method: "POST", body: fd });
      const json = await res.json();

      if (!res.ok || !json.ok) {
        if (
          res.status === 429 ||
          String(json.error || "").includes("API_KEY") ||
          String(json.error || "").includes("QUOTA")
        ) {
          setShowKeyInput(true);
        }
        throw new Error(json.error || "Generation failed");
      }

      const payload = createDefaultPayload(docType);
      payload.header.date = date;
      payload.data = json.data;

      if (photos.length > 0) {
        const aiCaptions =
          docType === "report" && Array.isArray(json.data?.suggestedCaptions)
            ? (json.data.suggestedCaptions as string[])
            : [];
        payload.photos = photos.map((p, idx) => ({
          id: p.id,
          name: p.file.name,
          mime: p.file.type || "image/jpeg",
          dataUrl: p.dataUrl,
          caption: p.caption.trim() || aiCaptions[idx] || "",
        }));
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      if (json.interactionId) {
        localStorage.setItem(INTERACTION_KEY, json.interactionId);
      } else {
        localStorage.removeItem(INTERACTION_KEY);
      }

      router.push(`/editor?type=${docType}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate document");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top Nav */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            All Templates
          </Link>
          <Image
            src="/template-assets/dpes-logo.png"
            alt="DPES"
            width={88}
            height={36}
            className="h-8 w-auto object-contain"
          />
        </div>

        {/* Template Selector */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div>
            <span className="inline-block rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 mb-2">
              {tpl.mastheadLabel}
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900">{tpl.label}</h1>
            <p className="text-xs text-slate-500 mt-1">{tpl.description}</p>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
            {TEMPLATE_LIST.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDocType(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  docType === t.id
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Error & Optional API Key */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-2.5 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        <form
          onSubmit={handleGenerate}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                Event / Document Title (Optional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`e.g. ${tpl.label === "Notice" ? "AI Bootcamp Registration Open" : "GenAI Hands-On Workshop"}`}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">
              Venue / Platform (Optional)
            </label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Seminar Hall, A-Block, DPCOE"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">
              Rough Notes &amp; Facts <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste rough bullet notes, names, numbers, expenses, speakers, or event details. Gemini will preserve all facts verbatim and format them into the exact official template schema."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">
              Special Instructions (Optional)
            </label>
            <input
              type="text"
              value={extraInstruction}
              onChange={(e) => setExtraInstruction(e.target.value)}
              placeholder="e.g. Keep objectives concise, emphasize hands-on coding sessions…"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {tpl.supportsPhotos && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600">
                Photographs (Optional)
              </label>
              {tpl.photoHint && (
                <p className="text-xs text-slate-500">{tpl.photoHint}</p>
              )}
              <ImageDropzone
                photos={photos}
                onAdd={(added) => setPhotos((prev) => [...prev, ...added].slice(0, 4))}
                onRemove={(id) => setPhotos((prev) => prev.filter((p) => p.id !== id))}
                onCaption={(id, caption) =>
                  setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, caption } : p)))
                }
              />
            </div>
          )}

          {/* Optional API key override */}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowKeyInput((s) => !s)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {showKeyInput ? "Hide Custom Gemini API Key" : "Use Custom Gemini API Key (Optional)"}
            </button>
            {showKeyInput && (
              <input
                type="password"
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  localStorage.setItem(API_KEY_STORAGE, e.target.value);
                }}
                placeholder="AIzaSy... (overrides server GEMINI_API_KEY)"
                className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-mono focus:border-blue-600 focus:outline-none"
              />
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleStartBlank}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-5 py-3 text-sm font-semibold transition-colors"
            >
              <FileEdit className="h-4 w-4" />
              Open Blank Official Template
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-3 text-sm font-bold shadow-sm transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Drafting with Gemini…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate with Gemini
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function WizardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
          Loading wizard…
        </div>
      }
    >
      <WizardInner />
    </Suspense>
  );
}

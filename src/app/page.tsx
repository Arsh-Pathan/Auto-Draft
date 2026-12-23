"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FileText,
  Mail,
  ReceiptIndianRupee,
  Users,
  ClipboardList,
  Megaphone,
  Lightbulb,
  ArrowRight,
  Trash2,
} from "lucide-react";
import { TEMPLATE_LIST, TEMPLATE_REGISTRY, type DocType } from "@/lib/constants";
import type { DocumentPayload } from "@/lib/schemas";

const STORAGE_KEY = "autodraft_v2_payload";

const ICONS: Record<DocType, React.ReactNode> = {
  report: <FileText className="h-6 w-6" />,
  application: <Mail className="h-6 w-6" />,
  budget_utilization: <ReceiptIndianRupee className="h-6 w-6" />,
  closing_meeting: <Users className="h-6 w-6" />,
  feedback_form: <ClipboardList className="h-6 w-6" />,
  notice: <Megaphone className="h-6 w-6" />,
  project_proposal: <Lightbulb className="h-6 w-6" />,
};

const ACCENTS: Record<string, string> = {
  blue: "bg-blue-50 text-blue-700 border-blue-200 hover:border-blue-400",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-200 hover:border-indigo-400",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200 hover:border-emerald-400",
  teal: "bg-teal-50 text-teal-700 border-teal-200 hover:border-teal-400",
  amber: "bg-amber-50 text-amber-700 border-amber-200 hover:border-amber-400",
  rose: "bg-rose-50 text-rose-700 border-rose-200 hover:border-rose-400",
  violet: "bg-violet-50 text-violet-700 border-violet-200 hover:border-violet-400",
};

export default function HomePage() {
  const [saved, setSaved] = useState<DocumentPayload | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSaved(JSON.parse(raw) as DocumentPayload);
    } catch {
      /* ignore corrupt storage */
    }
  }, []);

  function clearSaved() {
    localStorage.removeItem(STORAGE_KEY);
    setSaved(null);
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Image
              src="/template-assets/dpes-logo.png"
              alt="Dhole Patil Education Society"
              width={110}
              height={46}
              className="h-10 w-auto object-contain"
              priority
            />
            <div className="h-7 w-px bg-slate-300 hidden sm:block" />
            <div className="hidden sm:block">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                AI &amp; ML Club · DPCOE
              </p>
              <p className="text-xs text-slate-500">
                Official Document Studio · A.Y. 2026-27
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Image
              src="/template-assets/naac-badge.jpg"
              alt="NAAC A+ Accredited"
              width={56}
              height={40}
              className="h-9 w-auto object-contain hidden sm:block"
            />
            {saved && (
              <Link
                href={`/editor?type=${saved.docType}`}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold shadow-sm transition-colors"
              >
                Resume Draft
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 space-y-10">
        {/* Hero */}
        <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-8 md:p-12 shadow-xl">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-200 border border-white/15">
              Powered by Gemini Interactions API &amp; Structured JSON Output
            </span>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight">
              AutoDraft Studio
            </h1>
            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
              Generate pixel-accurate PDF and DOCX files across all 7 official DPCOE AI &amp; ML Club templates — built with strict Zod schema validation, self-healing retries, and stateful AI refinement.
            </p>
          </div>
        </section>

        {/* Saved Draft Banner */}
        {saved && (
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Saved Local Session
              </p>
              <p className="text-base font-bold text-slate-900">
                {TEMPLATE_REGISTRY[saved.docType]?.label || saved.docType} —{" "}
                <span className="font-medium text-slate-600">
                  {saved.data?.filename || "Untitled Draft"}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={clearSaved}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-600 px-3.5 py-2 text-xs font-semibold"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
              <Link
                href={`/editor?type=${saved.docType}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-semibold"
              >
                Open in Editor
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        )}

        {/* All 7 Templates Grid */}
        <section className="space-y-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Official Templates (7)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Directly integrated from the official AI &amp; ML Club DOCX templates without altering the originals.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {TEMPLATE_LIST.map((tpl) => {
              const accentBadge = ACCENTS[tpl.accent] || ACCENTS.blue;
              return (
                <Link
                  key={tpl.id}
                  href={`/wizard?type=${tpl.id}`}
                  className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-lg hover:border-blue-300 transition-all flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between">
                    <div className={`h-12 w-12 rounded-xl border flex items-center justify-center ${accentBadge}`}>
                      {ICONS[tpl.id]}
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {tpl.mastheadLabel}
                    </span>
                  </div>
                  <div className="space-y-1.5 flex-1">
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {tpl.label}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 group-hover:gap-2.5 transition-all">
                    Start Drafting
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 px-6 text-center text-xs text-slate-500">
        AI &amp; ML Club · Dhole Patil College of Engineering, Pune · Built with Next.js 15 &amp; Google GenAI SDK (`@google/genai`)
      </footer>
    </div>
  );
}

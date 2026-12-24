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
  Clock,
  FileCheck2,
  Download,
  Bot,
} from "lucide-react";
import { AgentConnectCard } from "@/frontend/AgentConnectCard";
import {
  CLUB_DISPLAY_NAME,
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_SEMESTER,
  TEMPLATE_LIST,
  TEMPLATE_REGISTRY,
  type DocType,
} from "@/lib/constants";
import type { DocumentPayload } from "@/lib/schemas";

const STORAGE_KEY = "autodraft_v2_payload";

const ICONS: Record<DocType, React.ReactNode> = {
  report: <FileText className="h-5 w-5" />,
  application: <Mail className="h-5 w-5" />,
  budget_utilization: <ReceiptIndianRupee className="h-5 w-5" />,
  closing_meeting: <Users className="h-5 w-5" />,
  feedback_form: <ClipboardList className="h-5 w-5" />,
  notice: <Megaphone className="h-5 w-5" />,
  project_proposal: <Lightbulb className="h-5 w-5" />,
};

const ICON_STYLES: Record<string, string> = {
  blue: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/80",
  indigo: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80",
  emerald: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80",
  teal: "bg-teal-50 text-teal-700 ring-1 ring-teal-200/80",
  amber: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80",
  rose: "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80",
  violet: "bg-violet-50 text-violet-700 ring-1 ring-violet-200/80",
};

const SHORT_DESCRIPTIONS: Record<DocType, string> = {
  report:
    "Post-event report with overview, speakers, objectives, session summary, photo gallery, and signatories.",
  application:
    "Formal permission and request letter addressed to the Principal, HOD, or faculty authorities.",
  budget_utilization:
    "Itemized expense breakdown with automatic totals, receipt links, outcomes, and approvals.",
  closing_meeting:
    "SDP closing meeting record with schedule, challenges, recommendations, and faculty attendance.",
  feedback_form:
    "Printable session feedback sheet with a 5-point rating matrix (Excellent to Poor) and comments section.",
  notice:
    "Official announcement or circular with audience, subject, body text, and institutional signatories.",
  project_proposal:
    "Technical proposal detailing scope, architecture, budget table, 30-day milestones, and references.",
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
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      {/* Top Institutional Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <Image
              src="/template-assets/dpes-logo.png"
              alt="Dhole Patil Education Society"
              width={110}
              height={44}
              className="h-9 w-auto object-contain shrink-0"
              priority
            />
            <div className="h-7 w-px bg-slate-200 hidden sm:block" />
            <div className="hidden sm:block min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#cc4125] leading-tight">
                Dhole Patil College of Engineering
              </p>
              <p className="text-xs font-medium text-slate-600 leading-tight mt-0.5">
                {CLUB_DISPLAY_NAME} · Document Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
              {DEFAULT_ACADEMIC_YEAR}, {DEFAULT_SEMESTER}
            </span>
            <Image
              src="/template-assets/naac-badge.jpg"
              alt="NAAC A+ Accredited"
              width={52}
              height={36}
              className="h-8 w-auto object-contain hidden sm:block"
            />
            {saved && (
              <Link
                href={`/editor?type=${saved.docType}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-semibold transition-colors"
              >
                <Clock className="h-3.5 w-3.5" />
                Resume Draft
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-10">
        {/* Clean Page Header */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-200 pb-8">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">
              Official Club Templates
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Create &amp; Export Club Documents
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
              Select a format below to prepare formatted reports, applications, notices, proposals, and records ready for PDF and Word export.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 shrink-0">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
              <FileCheck2 className="h-4 w-4 text-emerald-600" />
              <div>
                <p className="font-bold text-slate-900 leading-none">{TEMPLATE_LIST.length}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Official Formats</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
              <FileText className="h-4 w-4 text-blue-600" />
              <div>
                <p className="font-bold text-slate-900 leading-none">PDF &amp; DOCX</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Print-Ready</p>
              </div>
            </div>
            <a
              href="#ai-agent"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-800 px-4 py-2.5 text-xs font-semibold shadow-xs transition-colors"
            >
              <Bot className="h-4 w-4 text-slate-700" />
              Use with AI Agent
            </a>
          </div>
        </section>

        {/* Saved Draft Card */}
        {saved && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 flex items-center justify-center shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  Saved Draft
                </p>
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {TEMPLATE_REGISTRY[saved.docType]?.label || saved.docType}
                  {saved.data?.filename ? ` · ${saved.data.filename}` : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={clearSaved}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-600 px-3 py-2 text-xs font-medium transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Discard
              </button>
              <Link
                href={`/editor?type=${saved.docType}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-semibold transition-colors"
              >
                Continue Editing
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        )}

        {/* Template Cards Grid */}
        <section>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {TEMPLATE_LIST.map((tpl) => {
              const iconStyle = ICON_STYLES[tpl.accent] || ICON_STYLES.blue;
              return (
                <div
                  key={tpl.id}
                  className="group rounded-2xl border border-slate-200/90 bg-white p-6 flex flex-col gap-4 transition-all duration-200 hover:border-slate-300 hover:shadow-md hover:-translate-y-0.5"
                >
                  <Link href={`/wizard?type=${tpl.id}`} className="flex flex-col gap-4 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${iconStyle}`}>
                        {ICONS[tpl.id]}
                      </div>
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        {tpl.mastheadLabel}
                      </span>
                    </div>

                    <div className="space-y-1.5 flex-1">
                      <h2 className="text-[16px] font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                        {tpl.label}
                      </h2>
                      <p className="text-[13px] text-slate-600 leading-relaxed">
                        {SHORT_DESCRIPTIONS[tpl.id]}
                      </p>
                    </div>
                  </Link>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <Link
                      href={`/wizard?type=${tpl.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 transition-colors"
                    >
                      <span>Open Template</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>

                    <a
                      href={`/api/templates/${tpl.id}`}
                      download
                      title={`Download raw ${tpl.label} DOCX template`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-slate-700 px-2.5 py-1.5 text-[11px] font-semibold transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Raw DOCX
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* AI Agent & MCP Connect Card */}
        <AgentConnectCard />
      </main>

      {/* Clean Institutional Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p className="font-medium text-slate-700">
            {CLUB_DISPLAY_NAME} · Dhole Patil College of Engineering, Pune
          </p>
          <div className="flex items-center gap-4">
            <a
              href="/llms.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 transition-colors font-mono"
            >
              llms.txt
            </a>
            <a
              href="/api/mcp"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 transition-colors font-mono"
            >
              MCP
            </a>
            <span>{DEFAULT_ACADEMIC_YEAR} · {DEFAULT_SEMESTER}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

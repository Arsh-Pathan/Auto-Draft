"use client";
import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Download,
  FileText,
  Save,
  Check,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { TEMPLATE_REGISTRY, type DocType } from "@/lib/constants";
import { createDefaultPayload } from "@/lib/defaults";
import type { AnyDocumentData, DocumentPayload } from "@/lib/schemas";
import { buildExportFilename } from "@/lib/utils";
import { DocumentEditorForm } from "@/frontend/DocumentEditorForm";
import { AIChatPanel } from "@/frontend/AIChatPanel";
import { LivePreview } from "@/frontend/LivePreview";
import { ImageDropzone, type LocalPhoto } from "@/frontend/ImageDropzone";
import {
  ApiKeyManager,
  getOrderedKeyStrings,
  loadSavedApiKeys,
  type SavedApiKey,
} from "@/frontend/ApiKeyManager";

const STORAGE_KEY = "autodraft_v2_payload";
const INTERACTION_KEY = "autodraft_v2_interaction_id";

function EditorInner() {
  const params = useSearchParams();
  const qType = params.get("type") as DocType | null;
  const fallbackType: DocType =
    qType && qType in TEMPLATE_REGISTRY ? qType : "report";

  const [payload, setPayload] = useState<DocumentPayload>(() =>
    createDefaultPayload(fallbackType)
  );
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [interactionId, setInteractionId] = useState<string | undefined>(undefined);
  const [apiKeys, setApiKeys] = useState<SavedApiKey[]>([]);
  const [activeKeyId, setActiveKeyId] = useState<string | undefined>(undefined);
  const [savedNotice, setSavedNotice] = useState(false);
  const [busyExport, setBusyExport] = useState<"pdf" | "docx" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");

  useEffect(() => {
    try {
      const saved = loadSavedApiKeys();
      setApiKeys(saved);
      if (saved[0]) setActiveKeyId(saved[0].id);

      const savedInteraction = localStorage.getItem(INTERACTION_KEY);
      if (savedInteraction) setInteractionId(savedInteraction);

      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DocumentPayload;
        if (parsed?.docType && parsed.docType in TEMPLATE_REGISTRY) {
          setPayload(parsed);
          if (parsed.photos && parsed.photos.length > 0) {
            const reconstructed = parsed.photos.map((ph) => {
              const byteString = atob(ph.dataUrl.split(",")[1] || "");
              const ab = new ArrayBuffer(byteString.length);
              const ia = new Uint8Array(ab);
              for (let i = 0; i < byteString.length; i++) {
                ia[i] = byteString.charCodeAt(i);
              }
              const blob = new Blob([ab], { type: ph.mime || "image/jpeg" });
              const file = new File([blob], ph.name || "photo.jpg", {
                type: ph.mime || "image/jpeg",
              });
              return { id: ph.id, file, dataUrl: ph.dataUrl, caption: ph.caption };
            });
            setPhotos(reconstructed);
          }
        }
      }
    } catch {
      /* ignore corrupt storage */
    }
  }, []);

  const tpl = TEMPLATE_REGISTRY[payload.docType];

  function handleSave() {
    try {
      const toStore: DocumentPayload = {
        ...payload,
        photos: photos.map((p) => ({
          id: p.id,
          name: p.file.name,
          mime: p.file.type || "image/jpeg",
          dataUrl: p.dataUrl,
          caption: p.caption,
        })),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
      if (interactionId) localStorage.setItem(INTERACTION_KEY, interactionId);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2200);
    } catch {
      setError("Could not save draft locally (storage quota exceeded).");
    }
  }

  async function handleExport(kind: "pdf" | "docx") {
    setBusyExport(kind);
    setError(null);
    try {
      const fd = new FormData();
      const exportPayload: DocumentPayload = {
        ...payload,
        photos: photos.map((p) => ({
          id: p.id,
          name: p.file.name,
          mime: p.file.type || "image/jpeg",
          dataUrl: p.dataUrl,
          caption: p.caption,
        })),
      };
      fd.append("payload", JSON.stringify(exportPayload));
      photos.forEach((p) => fd.append("photos", p.file, p.file.name));

      const res = await fetch(`/api/${kind}`, { method: "POST", body: fd });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `Failed to export ${kind.toUpperCase()}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = buildExportFilename(
        payload.docType,
        kind,
        payload.data?.filename,
        payload.header?.date
      );
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Export ${kind} failed`);
    } finally {
      setBusyExport(null);
    }
  }

  const syncedPayload: DocumentPayload = {
    ...payload,
    photos: photos.map((p) => ({
      id: p.id,
      name: p.file.name,
      mime: p.file.type || "image/jpeg",
      dataUrl: p.dataUrl,
      caption: p.caption,
    })),
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
          <Image
            src="/template-assets/dpes-logo.png"
            alt="DPES"
            width={72}
            height={30}
            className="h-7 w-auto hidden sm:block"
          />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700 leading-none">
              {tpl.mastheadLabel}
            </p>
            <h1 className="text-sm font-bold text-slate-900">{tpl.label} Studio</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-3.5 py-2 text-xs font-semibold transition-colors"
          >
            {savedNotice ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            {savedNotice ? "Saved!" : "Save Draft"}
          </button>

          <button
            type="button"
            onClick={() => handleExport("pdf")}
            disabled={busyExport !== null}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white px-4 py-2 text-xs font-semibold transition-colors"
          >
            {busyExport === "pdf" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            PDF
          </button>

          <button
            type="button"
            onClick={() => handleExport("docx")}
            disabled={busyExport !== null}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 text-xs font-semibold transition-colors"
          >
            {busyExport === "docx" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5" />
            )}
            DOCX
          </button>
        </div>
      </header>

      {error && (
        <div className="mx-5 mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 flex items-center gap-2 text-xs text-red-700 font-medium">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Mobile / Tablet View Switcher */}
      <div className="lg:hidden sticky top-[57px] z-20 bg-white border-b border-slate-200 px-4 py-2 flex gap-2">
        <button
          type="button"
          onClick={() => setMobileTab("edit")}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-colors ${
            mobileTab === "edit"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          Edit Content
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("preview")}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-colors ${
            mobileTab === "preview"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          Live Preview
        </button>
      </div>

      {/* Split Workspace */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-3.5 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: AI Chat + Structured Editor */}
        <section
          className={`lg:col-span-5 space-y-4 ${
            mobileTab === "edit" ? "block" : "hidden lg:block"
          }`}
        >
          <AIChatPanel
            docType={payload.docType}
            data={payload.data}
            onUpdateData={(next: AnyDocumentData) =>
              setPayload((prev) => ({ ...prev, data: next }))
            }
            apiKeys={getOrderedKeyStrings(apiKeys, activeKeyId)}
            interactionId={interactionId}
            onInteractionId={(id) => {
              setInteractionId(id);
              if (id) localStorage.setItem(INTERACTION_KEY, id);
            }}
          />

          <ApiKeyManager
            keys={apiKeys}
            onChange={setApiKeys}
            activeId={activeKeyId}
            onSelectActive={setActiveKeyId}
          />

          {tpl.supportsPhotos && (
            <fieldset className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 shadow-xs">
              <legend className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                Photographs (up to 4)
              </legend>
              <ImageDropzone
                photos={photos}
                onAdd={(added) => setPhotos((prev) => [...prev, ...added].slice(0, 4))}
                onRemove={(id) => setPhotos((prev) => prev.filter((p) => p.id !== id))}
                onCaption={(id, caption) =>
                  setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, caption } : p)))
                }
              />
            </fieldset>
          )}

          <DocumentEditorForm
            payload={payload}
            onHeaderChange={(patch) =>
              setPayload((prev) => ({ ...prev, header: { ...prev.header, ...patch } }))
            }
            onSignatoriesChange={(patch) =>
              setPayload((prev) => ({
                ...prev,
                signatories: { ...prev.signatories, ...patch },
              }))
            }
            onDataChange={(next) => setPayload((prev) => ({ ...prev, data: next }))}
          />
        </section>

        {/* Right: Sticky A4 Preview */}
        <section
          className={`lg:col-span-7 lg:sticky lg:top-[76px] self-start ${
            mobileTab === "preview" ? "block" : "hidden lg:block"
          }`}
        >
          <LivePreview payload={syncedPayload} />
        </section>
      </main>
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
          Loading editor…
        </div>
      }
    >
      <EditorInner />
    </Suspense>
  );
}

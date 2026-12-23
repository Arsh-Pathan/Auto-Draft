"use client";
import React, { useEffect, useMemo, useState } from "react";
import { renderDocumentHtml } from "@/templates/document.html";
import type { DocumentPayload } from "@/lib/schemas";

type Props = {
  payload: DocumentPayload;
};

export function LivePreview({ payload }: Props) {
  const [assetBaseUrl, setAssetBaseUrl] = useState("http://localhost:3000/");

  useEffect(() => {
    setAssetBaseUrl(`${window.location.origin}/`);
  }, []);

  const html = useMemo(() => renderDocumentHtml(payload, { assetBaseUrl }), [payload, assetBaseUrl]);
  const [debounced, setDebounced] = useState(html);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(html), 120);
    return () => clearTimeout(id);
  }, [html]);

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] rounded-2xl border border-slate-200 bg-slate-100 overflow-hidden shadow-inner">
      <div className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-slate-200">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          <span className="text-xs font-semibold text-slate-700">Live A4 Preview</span>
        </div>
        <span className="text-[11px] font-medium text-slate-500">
          Matches PDF &amp; DOCX template
        </span>
      </div>
      <iframe
        title="Official Document Preview"
        srcDoc={debounced}
        className="w-full flex-1 bg-slate-100 border-0"
      />
    </div>
  );
}

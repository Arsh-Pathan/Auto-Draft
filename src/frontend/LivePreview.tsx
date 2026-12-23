"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { renderDocumentHtml } from "@/templates/document.html";
import type { DocumentPayload } from "@/lib/schemas";

type Props = {
  payload: DocumentPayload;
};

const A4_PX_WIDTH = 820; // ~210mm + outer screen padding

export function LivePreview({ payload }: Props) {
  const [assetBaseUrl, setAssetBaseUrl] = useState("http://localhost:3000/");
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(A4_PX_WIDTH);
  const [manualZoom, setManualZoom] = useState<number | null>(null);

  useEffect(() => {
    setAssetBaseUrl(`${window.location.origin}/`);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setContainerWidth(el.clientWidth || A4_PX_WIDTH);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const autoScale = Math.min(1, Math.max(0.35, (containerWidth - 8) / A4_PX_WIDTH));
  const scale = manualZoom ?? autoScale;

  const html = useMemo(
    () => renderDocumentHtml(payload, { assetBaseUrl }),
    [payload, assetBaseUrl]
  );
  const [debounced, setDebounced] = useState(html);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(html), 120);
    return () => clearTimeout(id);
  }, [html]);

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] lg:h-[calc(100vh-100px)] min-h-[480px] rounded-2xl border border-slate-200 bg-slate-100 overflow-hidden shadow-inner">
      <div className="flex items-center justify-between px-3.5 py-2 bg-white border-b border-slate-200 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
          <span className="text-xs font-semibold text-slate-700 truncate">
            Live A4 Preview
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setManualZoom(Math.max(0.35, +(scale - 0.1).toFixed(2)))}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            title="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="text-[11px] font-mono font-semibold text-slate-600 w-10 text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setManualZoom(Math.min(1.4, +(scale + 0.1).toFixed(2)))}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            title="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          {manualZoom !== null && (
            <button
              type="button"
              onClick={() => setManualZoom(null)}
              className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
              title="Reset auto-fit"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div ref={containerRef} className="flex-1 overflow-auto bg-slate-100">
        <div
          style={{
            width: `${A4_PX_WIDTH}px`,
            height: `${100 / scale}%`,
            minHeight: "100%",
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          <iframe
            title="Official Document Preview"
            srcDoc={debounced}
            className="w-full h-full bg-slate-100 border-0"
          />
        </div>
      </div>
    </div>
  );
}

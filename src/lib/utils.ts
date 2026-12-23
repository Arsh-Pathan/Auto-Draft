import type { DocType } from "./constants";
import { TEMPLATE_REGISTRY } from "./constants";

export function formatDateShort(input?: string): string {
  if (!input || !input.trim()) return "__/__/__";
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return input;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatDateFile(input?: string): string {
  const d = input ? new Date(input) : new Date();
  if (Number.isNaN(d.getTime())) return "00_00_0000";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}_${mm}_${d.getFullYear()}`;
}

export function isoToday(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function sanitizeFilenamePart(text: string): string {
  return text
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .slice(0, 60);
}

export function buildExportFilename(
  docType: DocType,
  ext: "pdf" | "docx",
  suggested?: string,
  date?: string
): string {
  const cleanSuggested = suggested ? sanitizeFilenamePart(suggested) : "";
  if (cleanSuggested) return `${cleanSuggested}.${ext}`;
  const label = sanitizeFilenamePart(TEMPLATE_REGISTRY[docType].label);
  return `AIML_${label}_${formatDateFile(date)}.${ext}`;
}

export function rfc5987(value: string): string {
  return encodeURIComponent(value)
    .replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/\*/g, "%2A");
}

export function formatINR(value: number | string): string {
  const num = typeof value === "number" ? value : Number(String(value).replace(/[^\d.-]/g, ""));
  if (Number.isNaN(num)) return String(value || "0.00");
  return num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function escapeHtml(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

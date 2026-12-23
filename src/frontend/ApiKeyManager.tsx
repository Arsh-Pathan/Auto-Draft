"use client";
import React, { useState } from "react";
import { KeyRound, Plus, Trash2, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";

export type SavedApiKey = {
  id: string;
  label: string;
  key: string;
};

export const API_KEYS_STORAGE = "autodraft_gemini_api_keys";
export const LEGACY_API_KEY_STORAGE = "autodraft_gemini_api_key";

export function loadSavedApiKeys(): SavedApiKey[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(API_KEYS_STORAGE);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedApiKey[];
      if (Array.isArray(parsed)) return parsed.filter((k) => k?.key?.trim());
    }
    const legacy = localStorage.getItem(LEGACY_API_KEY_STORAGE);
    if (legacy?.trim()) {
      const migrated: SavedApiKey[] = [
        { id: "key-1", label: "Key 1", key: legacy.trim() },
      ];
      localStorage.setItem(API_KEYS_STORAGE, JSON.stringify(migrated));
      return migrated;
    }
  } catch {
    /* ignore */
  }
  return [];
}

export function saveApiKeys(keys: SavedApiKey[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(API_KEYS_STORAGE, JSON.stringify(keys));
  if (keys[0]?.key) {
    localStorage.setItem(LEGACY_API_KEY_STORAGE, keys[0].key);
  } else {
    localStorage.removeItem(LEGACY_API_KEY_STORAGE);
  }
}

export function getOrderedKeyStrings(keys: SavedApiKey[], activeId?: string): string[] {
  const clean = keys.filter((k) => k.key.trim());
  if (!activeId) return clean.map((k) => k.key.trim());
  const active = clean.find((k) => k.id === activeId);
  const rest = clean.filter((k) => k.id !== activeId);
  return [...(active ? [active] : []), ...rest].map((k) => k.key.trim());
}

function maskKey(key: string): string {
  const k = key.trim();
  if (k.length <= 10) return "••••••";
  return `${k.slice(0, 6)}…${k.slice(-4)}`;
}

type Props = {
  keys: SavedApiKey[];
  onChange: (next: SavedApiKey[]) => void;
  activeId?: string;
  onSelectActive?: (id: string) => void;
  defaultOpen?: boolean;
};

export function ApiKeyManager({
  keys,
  onChange,
  activeId,
  onSelectActive,
  defaultOpen = false,
}: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const [label, setLabel] = useState("");
  const [keyInput, setKeyInput] = useState("");

  function handleAdd() {
    const trimmed = keyInput.trim();
    if (!trimmed) return;
    if (keys.some((k) => k.key.trim() === trimmed)) {
      setKeyInput("");
      return;
    }
    const next: SavedApiKey[] = [
      ...keys,
      {
        id: `key-${Date.now()}`,
        label: label.trim() || `Key ${keys.length + 1}`,
        key: trimmed,
      },
    ];
    onChange(next);
    saveApiKeys(next);
    if (next.length === 1 && onSelectActive) {
      onSelectActive(next[0].id);
    }
    setLabel("");
    setKeyInput("");
  }

  function handleRemove(id: string) {
    const next = keys.filter((k) => k.id !== id);
    onChange(next);
    saveApiKeys(next);
    if (activeId === id && onSelectActive && next[0]) {
      onSelectActive(next[0].id);
    }
  }

  const effectiveActiveId = activeId || keys[0]?.id;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-100/70 transition-colors"
      >
        <span className="flex items-center gap-2">
          <KeyRound className="h-3.5 w-3.5 text-slate-500" />
          API Keys ({keys.length > 0 ? `${keys.length} saved · auto-failover` : "using server default"})
        </span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <div className="p-3.5 pt-2 space-y-3 border-t border-slate-200/80 bg-white">
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Add keys from separate Google accounts. If one key hits its quota limit, requests automatically switch to the next key in order. Stored only in your browser.
          </p>

          {keys.length > 0 && (
            <div className="space-y-1.5">
              {keys.map((item) => {
                const isActive = item.id === effectiveActiveId;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                      isActive
                        ? "border-emerald-300 bg-emerald-50/70"
                        : "border-slate-200 bg-slate-50/60"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectActive?.(item.id)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                      title="Set as primary key"
                    >
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isActive ? "text-emerald-600" : "text-slate-300"
                        }`}
                      />
                      <span className="font-semibold text-slate-800 truncate">
                        {item.label}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 shrink-0">
                        {maskKey(item.key)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                      title="Remove key"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Label (e.g. Account 2)"
              className="sm:col-span-4 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
            />
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              placeholder="Paste AIzaSy... key"
              className="sm:col-span-6 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono focus:border-blue-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAdd}
              disabled={!keyInput.trim()}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white px-2.5 py-1.5 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

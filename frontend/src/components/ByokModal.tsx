"use client";

import { ShieldCheck, X } from "lucide-react";
import type { ApiOverrides } from "@/lib/types";

interface ByokModalProps {
  isOpen: boolean;
  overrides: ApiOverrides;
  onChange: (updater: (prev: ApiOverrides) => ApiOverrides) => void;
  onClose: () => void;
}

export function ByokModal({ isOpen, overrides, onChange, onClose }: ByokModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Provider Keys and Model Routing"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div className="glass-panel w-full max-w-lg rounded-2xl p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-cyan-500" />
            <h2 className="text-base font-bold">
              Provider Keys & Nebius Model Routing (BYOK)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className="rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-slate-500/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-[var(--text-secondary)]">
          Leave blank to use server-side environment variables or Instant Demo Mode.
          Keys entered here stay strictly in React memory (never saved to localStorage).
        </p>

        <div className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Nebius Token Factory API Key
            </label>
            <input
              type="password"
              autoComplete="off"
              value={overrides.nebius_api_key || ""}
              onChange={(e) =>
                onChange((p) => ({ ...p, nebius_api_key: e.target.value }))
              }
              placeholder="eyJ... (from Nebius Token Factory)"
              className="theme-input w-full rounded-xl px-3 py-2 outline-none focus:border-cyan-500"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                Fast Triage Model
              </label>
              <input
                type="text"
                value={overrides.triage_model || ""}
                onChange={(e) =>
                  onChange((p) => ({ ...p, triage_model: e.target.value }))
                }
                className="theme-input w-full rounded-xl px-3 py-2 font-mono outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                NVIDIA Reasoning Model
              </label>
              <input
                type="text"
                value={overrides.reasoning_model || ""}
                onChange={(e) =>
                  onChange((p) => ({ ...p, reasoning_model: e.target.value }))
                }
                className="theme-input w-full rounded-xl px-3 py-2 font-mono outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Tavily API Key
            </label>
            <input
              type="password"
              autoComplete="off"
              value={overrides.tavily_api_key || ""}
              onChange={(e) =>
                onChange((p) => ({ ...p, tavily_api_key: e.target.value }))
              }
              placeholder="tvly-..."
              className="theme-input w-full rounded-xl px-3 py-2 outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-secondary)]">
              Composio API Key
            </label>
            <input
              type="password"
              autoComplete="off"
              value={overrides.composio_api_key || ""}
              onChange={(e) =>
                onChange((p) => ({ ...p, composio_api_key: e.target.value }))
              }
              placeholder="ak_..."
              className="theme-input w-full rounded-xl px-3 py-2 outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-cyan-500/20 transition hover:brightness-110"
          >
            Save & Close
          </button>
        </div>
      </div>
    </div>
  );
}

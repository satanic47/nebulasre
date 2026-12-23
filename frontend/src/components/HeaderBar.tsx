"use client";

import {
  Compass,
  Cpu,
  Globe,
  KeyRound,
  Moon,
  ShieldAlert,
  Sparkles,
  Sun,
  Workflow,
} from "lucide-react";
import { memo } from "react";
import { useTheme } from "@/components/ThemeProvider";
import type { ApiOverrides, ProviderStatus } from "@/lib/types";

interface HeaderBarProps {
  status: ProviderStatus | null;
  overrides: ApiOverrides;
  onOpenSettings: () => void;
  onStartTour: () => void;
}

const StatusPill = memo(function StatusPill({
  label,
  active,
  icon: Icon,
}: {
  label: string;
  active: boolean;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
        active
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
          : "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300"
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{label}</span>
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500 dark:bg-emerald-400" : "bg-amber-500 dark:bg-amber-400"
        }`}
      />
    </div>
  );
});

export const HeaderBar = memo(function HeaderBar({
  status,
  overrides,
  onOpenSettings,
  onStartTour,
}: HeaderBarProps) {
  const { theme, toggleTheme } = useTheme();

  const nebiusLive =
    Boolean(overrides.nebius_api_key?.trim()) ||
    status?.nebius_token_factory === "configured";
  const tavilyLive =
    Boolean(overrides.tavily_api_key?.trim()) || status?.tavily === "configured";
  const composioLive =
    Boolean(overrides.composio_api_key?.trim()) || status?.composio === "configured";
  const gpuConnected = status?.nebius_ai_cloud_gpu === "connected";

  return (
    <header
      style={{ backgroundColor: "var(--bg-header)" }}
      className="sticky top-0 z-30 border-b border-[var(--border-panel)] backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div data-tour="brand" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/25">
            <ShieldAlert className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight">NebulaSRE</span>
              <span className="rounded-md bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-300">
                War-Room Agent
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Nebius Token Factory • NVIDIA Nemotron • Tavily • Composio
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div data-tour="status-pills" className="flex flex-wrap items-center gap-2">
            <StatusPill
              label={nebiusLive ? "Nebius: Live" : "Nebius: Demo Mode"}
              active={nebiusLive}
              icon={Sparkles}
            />
            <StatusPill
              label={gpuConnected ? "Nebius GPU: Live" : "GPU Cluster: Local"}
              active={gpuConnected}
              icon={Cpu}
            />
            <StatusPill
              label={tavilyLive ? "Tavily: Live" : "Tavily: Demo Mode"}
              active={tavilyLive}
              icon={Globe}
            />
            <StatusPill
              label={composioLive ? "Composio: Live" : "Composio: Sim Ready"}
              active={composioLive}
              icon={Workflow}
            />
          </div>

          <div data-tour="theme-toggle" className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="sub-panel inline-flex items-center justify-center rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:border-cyan-500/50 hover:text-cyan-500"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>

            <button
              type="button"
              onClick={onStartTour}
              aria-label="Start 10-step guided tour"
              className="sub-panel inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-cyan-500/50 hover:text-cyan-500"
            >
              <Compass className="h-3.5 w-3.5 text-cyan-500" />
              <span>Tour</span>
            </button>
          </div>

          <button
            type="button"
            data-tour="byok-button"
            onClick={onOpenSettings}
            className="sub-panel inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-cyan-500/50"
          >
            <KeyRound className="h-3.5 w-3.5 text-cyan-500" />
            <span>API Keys (BYOK)</span>
          </button>
        </div>
      </div>
    </header>
  );
});

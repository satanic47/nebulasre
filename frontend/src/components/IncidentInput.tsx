"use client";

import { Flame, Loader2, Play, Server, Terminal } from "lucide-react";
import { memo } from "react";
import type { SampleIncident } from "@/lib/types";

interface IncidentInputProps {
  samples: SampleIncident[];
  title: string;
  environment: string;
  serviceName: string;
  rawLogs: string;
  isRunning: boolean;
  onTitleChange: (v: string) => void;
  onEnvironmentChange: (v: string) => void;
  onServiceNameChange: (v: string) => void;
  onRawLogsChange: (v: string) => void;
  onSelectSample: (sample: SampleIncident) => void;
  onSubmit: () => void;
}

export const IncidentInput = memo(function IncidentInput({
  samples,
  title,
  environment,
  serviceName,
  rawLogs,
  isRunning,
  onTitleChange,
  onEnvironmentChange,
  onServiceNameChange,
  onRawLogsChange,
  onSelectSample,
  onSubmit,
}: IncidentInputProps) {
  return (
    <section
      aria-label="Incident Telemetry Input"
      className="glass-panel rounded-2xl p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/15">
            <Flame className="h-4 w-4 text-rose-500" />
          </div>
          <h1 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Incident Telemetry & Stack Trace
          </h1>
        </div>

        <div data-tour="scenario-presets" className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[var(--text-muted)]">Load scenario:</span>
          {samples.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSample(s)}
              disabled={isRunning}
              className="sub-panel rounded-lg px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:border-cyan-500/50 hover:text-cyan-500 disabled:opacity-50"
            >
              {s.id}
            </button>
          ))}
        </div>
      </div>

      <div data-tour="incident-meta" className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
            Incident Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="e.g. Inference Pod CrashLoopBackOff"
            className="theme-input w-full rounded-xl px-3 py-2 text-sm outline-none transition focus:border-cyan-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
            Environment
          </label>
          <input
            type="text"
            value={environment}
            onChange={(e) => onEnvironmentChange(e.target.value)}
            placeholder="production-us-east"
            className="theme-input w-full rounded-xl px-3 py-2 text-sm outline-none transition focus:border-cyan-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Server className="h-3 w-3" /> Service Name
            </span>
          </label>
          <input
            type="text"
            value={serviceName}
            onChange={(e) => onServiceNameChange(e.target.value)}
            placeholder="nemotron-inference-worker"
            className="theme-input w-full rounded-xl px-3 py-2 text-sm outline-none transition focus:border-cyan-500"
          />
        </div>
      </div>

      <div data-tour="raw-logs" className="mt-3">
        <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
          <Terminal className="h-3.5 w-3.5" /> Raw Production Logs / Stack Trace
        </label>
        <textarea
          rows={6}
          value={rawLogs}
          onChange={(e) => onRawLogsChange(e.target.value)}
          placeholder="Paste Kubernetes, vLLM, Redis, Postgres, or application logs here..."
          className="theme-input w-full rounded-xl p-3 font-mono text-xs leading-relaxed outline-none transition focus:border-cyan-500"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-[var(--text-muted)]">
          Pipeline: GPU Log Clustering → Nebius Triage → Tavily CVE Search → NVIDIA Nemotron RCA → Composio Actions
        </p>
        <button
          type="button"
          data-tour="launch-button"
          onClick={onSubmit}
          disabled={isRunning || title.trim().length < 3 || rawLogs.trim().length < 10}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition hover:from-cyan-400 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isRunning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Running War-Room...</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" />
              <span>Launch War-Room</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
});

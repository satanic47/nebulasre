"use client";

import { Activity, Cpu, Database, Gauge } from "lucide-react";
import { memo } from "react";
import type { ProviderTelemetry } from "@/lib/types";

export const TelemetryDrawer = memo(function TelemetryDrawer({
  telemetry,
}: {
  telemetry: ProviderTelemetry | null;
}) {
  if (!telemetry) return null;

  return (
    <section
      aria-label="Execution Telemetry"
      className="glass-panel rounded-2xl p-4"
    >
      <div className="mb-3 flex items-center gap-2">
        <Activity className="h-4 w-4 text-cyan-500" />
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Nebius & Partner Execution Telemetry
        </h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sub-panel rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Cpu className="h-3.5 w-3.5 text-cyan-500" />
            <span>Nebius Token Factory</span>
          </div>
          <p className="mt-1 truncate font-mono text-xs font-semibold text-[var(--text-primary)]">
            {telemetry.nebius_model_reasoning}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {telemetry.nebius_live ? "Live API Call" : "Demo Fallback"}
          </p>
        </div>

        <div className="sub-panel rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Database className="h-3.5 w-3.5 text-emerald-500" />
            <span>NVIDIA / Nebius Cloud</span>
          </div>
          <p className="mt-1 truncate text-xs font-semibold text-[var(--text-primary)]">
            {telemetry.nvidia_gpu_backend}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            Triage: {telemetry.nebius_model_triage}
          </p>
        </div>

        <div className="sub-panel rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Gauge className="h-3.5 w-3.5 text-amber-500" />
            <span>Token Usage</span>
          </div>
          <p className="mt-1 text-xs font-semibold tabular-nums text-[var(--text-primary)]">
            {telemetry.prompt_tokens + telemetry.completion_tokens} total tokens
          </p>
          <p className="mt-0.5 text-[11px] tabular-nums text-[var(--text-muted)]">
            {telemetry.prompt_tokens} prompt / {telemetry.completion_tokens} completion
          </p>
        </div>

        <div className="sub-panel rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Activity className="h-3.5 w-3.5 text-fuchsia-500" />
            <span>End-to-End Latency</span>
          </div>
          <p className="mt-1 text-xs font-semibold tabular-nums text-[var(--text-primary)]">
            {telemetry.total_latency_ms} ms
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            Tavily: {telemetry.tavily_live ? "Live" : "Demo"} • Composio:{" "}
            {telemetry.composio_live ? "Live" : "Sim"}
          </p>
        </div>
      </div>
    </section>
  );
});

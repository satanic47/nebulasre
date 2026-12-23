"use client";

import { CheckCircle2, Circle, Cpu, Globe, Loader2, Sparkles, Workflow } from "lucide-react";
import { memo } from "react";

export type StageState = "idle" | "running" | "done";

export interface PipelineStages {
  triage: StageState;
  research: StageState;
  rca: StageState;
  actions: StageState;
}

const STAGE_META = [
  {
    key: "triage" as const,
    title: "1. GPU Log Clustering & Triage",
    subtitle: "Nebius AI Cloud + Fast Triage Model",
    icon: Cpu,
  },
  {
    key: "research" as const,
    title: "2. Live CVE & Issue Research",
    subtitle: "Tavily Advanced Search",
    icon: Globe,
  },
  {
    key: "rca" as const,
    title: "3. Deep Root-Cause Analysis",
    subtitle: "NVIDIA Nemotron on Nebius Token Factory",
    icon: Sparkles,
  },
  {
    key: "actions" as const,
    title: "4. Remediation Action Plan",
    subtitle: "Composio Slack / GitHub / Linear / Notion",
    icon: Workflow,
  },
];

export const PipelineTimeline = memo(function PipelineTimeline({
  stages,
}: {
  stages: PipelineStages;
}) {
  return (
    <section
      data-tour="pipeline-timeline"
      aria-label="Autonomous War-Room Pipeline"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {STAGE_META.map((item) => {
        const state = stages[item.key];
        const Icon = item.icon;
        return (
          <div
            key={item.key}
            className={`rounded-xl border p-3.5 backdrop-blur-md transition ${
              state === "running"
                ? "border-cyan-500/60 bg-cyan-50/95 shadow-md shadow-cyan-500/10 dark:bg-slate-900/90"
                : state === "done"
                ? "border-emerald-500/50 bg-emerald-50/95 dark:bg-slate-900/90"
                : "glass-panel"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Icon
                  className={`h-4 w-4 ${
                    state === "running"
                      ? "text-cyan-500"
                      : state === "done"
                      ? "text-emerald-500"
                      : "text-[var(--text-muted)]"
                  }`}
                />
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {item.title}
                </span>
              </div>
              {state === "running" ? (
                <Loader2 className="h-4 w-4 animate-spin text-cyan-500" />
              ) : state === "done" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              ) : (
                <Circle className="h-4 w-4 text-[var(--text-muted)] opacity-50" />
              )}
            </div>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">{item.subtitle}</p>
          </div>
        );
      })}
    </section>
  );
});

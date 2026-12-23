"use client";

import { CheckCircle2, Loader2, Play, Workflow } from "lucide-react";
import { memo, useState } from "react";
import type { RemediationAction } from "@/lib/types";

interface ActionCenterProps {
  actions: RemediationAction[];
  onExecute: (action: RemediationAction, dryRun: boolean) => Promise<void>;
}

const TOOLKIT_BADGE: Record<RemediationAction["toolkit"], string> = {
  slack: "bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300 border-fuchsia-500/30",
  github: "bg-slate-500/15 text-[var(--text-primary)] border-slate-500/30",
  linear: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30",
  notion: "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30",
};

export const ActionCenter = memo(function ActionCenter({
  actions,
  onExecute,
}: ActionCenterProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dryRun, setDryRun] = useState<boolean>(true);

  if (actions.length === 0) return null;

  const handleRun = async (action: RemediationAction) => {
    setBusyId(action.action_id);
    try {
      await onExecute(action, dryRun);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      aria-label="Composio Incident Action Center"
      className="glass-panel rounded-2xl p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Workflow className="h-4 w-4 text-cyan-500" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Composio Incident Action Center
          </h2>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={dryRun}
            onChange={(e) => setDryRun(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-500 accent-cyan-500"
          />
          <span>Safe Dry-Run Mode (uncheck for live Composio OAuth execution)</span>
        </label>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {actions.map((act) => {
          const isBusy = busyId === act.action_id;
          const isDone = act.status === "executed" || act.status === "simulated";
          return (
            <div
              key={act.action_id}
              className="sub-panel flex flex-col justify-between rounded-xl p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${TOOLKIT_BADGE[act.toolkit]}`}
                  >
                    {act.toolkit} • {act.tool_name}
                  </span>
                  {isDone && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-500">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {act.status}
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                  {act.title}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {act.description}
                </p>

                {act.execution_result && (
                  <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-700 dark:text-emerald-200">
                    {act.execution_result}
                  </div>
                )}
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleRun(act)}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-700 transition hover:bg-cyan-500/25 disabled:opacity-50 dark:text-cyan-200"
                >
                  {isBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  <span>{isDone ? "Re-run Action" : "Execute via Composio"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
});

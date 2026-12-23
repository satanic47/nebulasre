"use client";

import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  FileCode2,
  ShieldCheck,
} from "lucide-react";
import { memo, useState } from "react";
import type { ResearchResult, RootCauseAnalysis, TriageResult } from "@/lib/types";

interface RcaReportProps {
  triage: TriageResult | null;
  research: ResearchResult | null;
  rca: RootCauseAnalysis | null;
}

export const RcaReport = memo(function RcaReport({
  triage,
  research,
  rca,
}: RcaReportProps) {
  const [copiedPatch, setCopiedPatch] = useState(false);

  if (!triage && !research && !rca) return null;

  const handleCopyPatch = async (patch: string) => {
    try {
      await navigator.clipboard.writeText(patch);
      setCopiedPatch(true);
      window.setTimeout(() => setCopiedPatch(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="space-y-5">
      {triage && (
        <section className="glass-panel rounded-2xl p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Log Deduplication & Triage
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 font-bold text-rose-500 dark:text-rose-300">
                {triage.severity}
              </span>
              <span className="sub-panel rounded-full px-2.5 py-0.5 text-[var(--text-secondary)]">
                {triage.category}
              </span>
              <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 font-medium text-cyan-600 dark:text-cyan-300">
                {triage.total_lines_processed} lines → {triage.clusters.length} clusters
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {triage.clusters.slice(0, 5).map((c) => (
              <div
                key={c.cluster_id}
                className="sub-panel flex flex-col gap-1 rounded-xl p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        c.severity === "CRITICAL"
                          ? "bg-rose-500/20 text-rose-600 dark:text-rose-300"
                          : c.severity === "ERROR"
                          ? "bg-amber-500/20 text-amber-600 dark:text-amber-300"
                          : "bg-slate-500/20 text-[var(--text-secondary)]"
                      }`}
                    >
                      {c.severity}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">×{c.count}</span>
                    <span className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
                      anomaly {Math.round(c.anomaly_score * 100)}%
                    </span>
                  </div>
                  <p className="mt-1 truncate font-mono text-xs text-[var(--text-primary)]">
                    {c.representative_line}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {research && (
        <section className="glass-panel rounded-2xl p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-cyan-500" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Tavily External Intelligence
              </h2>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                research.live_mode
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                  : "bg-amber-500/15 text-amber-600 dark:text-amber-300"
              }`}
            >
              {research.live_mode ? "Live Tavily Search" : "Demo Curated Advisories"}
            </span>
          </div>

          <p className="mb-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            {research.synthesis}
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            {research.sources.map((src) => (
              <a
                key={src.url}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="sub-panel group rounded-xl p-3 transition hover:border-cyan-500/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-cyan-600 group-hover:underline dark:text-cyan-300">
                    {src.title}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] group-hover:text-cyan-500" />
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">
                  {src.snippet}
                </p>
                <div className="mt-2 flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
                  <span className="uppercase">{src.source_type}</span>
                  <span>•</span>
                  <span>relevance {Math.round(src.score * 100)}%</span>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {rca && (
        <section className="glass-panel rounded-2xl p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                NVIDIA Nemotron Root-Cause Analysis
              </h2>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
              Confidence {Math.round(rca.confidence * 100)}%
            </span>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Executive Summary
              </h3>
              <p className="mt-1 leading-relaxed text-[var(--text-primary)]">
                {rca.summary}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sub-panel rounded-xl p-3.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-500 dark:text-rose-300">
                  Root Cause
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {rca.root_cause}
                </p>
              </div>
              <div className="sub-panel rounded-xl p-3.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-500 dark:text-amber-300">
                  Blast Radius
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {rca.blast_radius}
                </p>
              </div>
            </div>

            <div>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <CheckSquare className="h-3.5 w-3.5 text-cyan-500" /> Immediate Mitigation Steps
              </h3>
              <ul className="space-y-1.5">
                {rca.immediate_mitigation.map((step, idx) => (
                  <li
                    key={idx}
                    className="sub-panel flex items-start gap-2 rounded-lg px-3 py-2 text-xs text-[var(--text-primary)]"
                  >
                    <span className="font-bold text-cyan-500">{idx + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Permanent Fix
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {rca.permanent_fix}
              </p>
            </div>

            {rca.suggested_patch && (
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <FileCode2 className="h-3.5 w-3.5 text-emerald-500" /> Suggested Patch Diff
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopyPatch(rca.suggested_patch!)}
                    aria-label="Copy suggested patch diff"
                    className="sub-panel inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-cyan-500/50 hover:text-cyan-500"
                  >
                    {copiedPatch ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-500" />
                        <span className="text-emerald-500">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy Patch</span>
                      </>
                    )}
                  </button>
                </div>
                <pre
                  style={{ backgroundColor: "var(--bg-code)" }}
                  className="overflow-x-auto rounded-xl border border-slate-800 p-3.5 font-mono text-xs text-emerald-300"
                >
                  {rca.suggested_patch}
                </pre>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
});

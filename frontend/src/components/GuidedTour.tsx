"use client";

import { ArrowLeft, ArrowRight, Check, Compass, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

export interface TourStep {
  target: string;
  title: string;
  description: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    target: '[data-tour="brand"]',
    title: "Welcome to NebulaSRE",
    description:
      "Your Autonomous SRE & Incident War-Room powered by Nebius Token Factory, NVIDIA Nemotron, Tavily, and Composio.",
  },
  {
    target: '[data-tour="status-pills"]',
    title: "Live Provider Status",
    description:
      "Monitor real-time connectivity for Nebius Token Factory, Nebius AI Cloud GPU clustering, Tavily search, and Composio actions.",
  },
  {
    target: '[data-tour="theme-toggle"]',
    title: "Theme & Tour Controls",
    description:
      "Switch between Dark and Light themes anytime, or relaunch this 10-step guided tour whenever you need a refresher.",
  },
  {
    target: '[data-tour="byok-button"]',
    title: "Bring Your Own Keys (BYOK)",
    description:
      "Paste your Nebius, Tavily, or Composio keys in memory—never persisted to browser storage—or switch Nebius model routing on the fly.",
  },
  {
    target: '[data-tour="scenario-presets"]',
    title: "1-Click Incident Presets",
    description:
      "Load realistic production incidents (vLLM CUDA OOM, Redis TLS handshake failures, or Postgres deadlocks) in one click.",
  },
  {
    target: '[data-tour="incident-meta"]',
    title: "Incident Context",
    description:
      "Specify the incident title, target environment, and affected microservice so the agent tailors its research and remediation.",
  },
  {
    target: '[data-tour="raw-logs"]',
    title: "Raw Logs & Stack Traces",
    description:
      "Paste noisy Kubernetes, GPU, or application logs here. Semantic clustering deduplicates repeated lines before LLM reasoning.",
  },
  {
    target: '[data-tour="launch-button"]',
    title: "Launch the War-Room",
    description:
      "Start the real-time SSE pipeline: GPU log clustering -> Nebius triage -> Tavily CVE search -> NVIDIA Nemotron RCA.",
  },
  {
    target: '[data-tour="pipeline-timeline"]',
    title: "4-Stage Streaming Pipeline",
    description:
      "Watch each autonomous agent stage transition from running to complete in real time with zero page reloads.",
  },
  {
    target: '[data-tour="workspace-results"]',
    title: "Telemetry, RCA & Composio Actions",
    description:
      "Inspect token/latency telemetry, cited Tavily advisories, NVIDIA Nemotron's patch diff, and dispatch Slack, GitHub, Linear, or Notion actions.",
  },
];

interface GuidedTourProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function GuidedTour({ isOpen, onClose }: GuidedTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);

  const finishTour = useCallback(() => {
    window.localStorage.setItem("nebulasre-tour-done", "true");
    setStepIndex(0);
    setRect(null);
    onClose();
  }, [onClose]);

  const measureTarget = useCallback(() => {
    const step = TOUR_STEPS[stepIndex];
    const el = document.querySelector(step.target);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = 6;
    setRect({
      top: Math.max(0, r.top - pad),
      left: Math.max(0, r.left - pad),
      width: r.width + pad * 2,
      height: r.height + pad * 2,
    });
  }, [stepIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const step = TOUR_STEPS[stepIndex];
    const el = document.querySelector(step.target);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    measureTarget();
    const timer = window.setTimeout(measureTarget, 260);
    window.addEventListener("resize", measureTarget);
    window.addEventListener("scroll", measureTarget, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", measureTarget);
      window.removeEventListener("scroll", measureTarget, true);
    };
  }, [isOpen, stepIndex, measureTarget]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") finishTour();
      if (e.key === "ArrowRight") {
        setStepIndex((i) => (i < TOUR_STEPS.length - 1 ? i + 1 : i));
      }
      if (e.key === "ArrowLeft") {
        setStepIndex((i) => (i > 0 ? i - 1 : 0));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, finishTour]);

  if (!isOpen) return null;

  const current = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const progressPct = Math.round(((stepIndex + 1) / TOUR_STEPS.length) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="NebulaSRE Guided Tour"
      className="fixed inset-0 z-40 pointer-events-none"
    >
      {/* Click-catcher to dismiss when clicking outside */}
      <div
        className="fixed inset-0 pointer-events-auto"
        onClick={finishTour}
      />

      {/* True spotlight cutout: dims surroundings while keeping target 100% sharp */}
      {rect ? (
        <div
          aria-hidden="true"
          className="fixed rounded-xl ring-2 ring-cyan-400 transition-all duration-200 pointer-events-none"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: "0 0 0 9999px rgba(2, 6, 23, 0.72), 0 0 24px rgba(6, 182, 212, 0.45)",
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-slate-950/70 pointer-events-none" />
      )}

      {/* Floating Tour Card */}
      <div className="fixed bottom-5 right-5 z-50 w-[min(92vw,410px)] pointer-events-auto rounded-2xl border border-cyan-500/40 bg-slate-900/95 p-5 text-slate-100 shadow-2xl shadow-cyan-500/20 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
            <Compass className="h-3.5 w-3.5" />
            <span>
              Step {stepIndex + 1} of {TOUR_STEPS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={finishTour}
            aria-label="Skip guided tour"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <span>Skip Tour</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <h3 className="mt-3.5 text-base font-bold text-white">{current.title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          {current.description}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={finishTour}
            className="text-xs font-medium text-slate-400 underline-offset-2 hover:text-slate-200 hover:underline"
          >
            Skip anytime (Esc)
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              disabled={isFirst}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>

            {isLast ? (
              <button
                type="button"
                onClick={finishTour}
                className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:brightness-110"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Finish Tour</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
              >
                <span>Next</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

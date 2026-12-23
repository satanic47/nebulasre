"use client";

import { MotionConfig } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActionCenter } from "@/components/ActionCenter";
import { Ambient3DBackdrop } from "@/components/Ambient3DBackdrop";
import { ByokModal } from "@/components/ByokModal";
import { GuidedTour } from "@/components/GuidedTour";
import { HeaderBar } from "@/components/HeaderBar";
import { IncidentInput } from "@/components/IncidentInput";
import { PipelineTimeline, type PipelineStages } from "@/components/PipelineTimeline";
import { RcaReport } from "@/components/RcaReport";
import { StudioCard3D } from "@/components/StudioCard3D";
import { TelemetryDrawer } from "@/components/TelemetryDrawer";
import type {
  ApiOverrides,
  ProviderStatus,
  ProviderTelemetry,
  RemediationAction,
  ResearchResult,
  RootCauseAnalysis,
  SampleIncident,
  TriageResult,
  WarRoomReport,
} from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const INITIAL_STAGES: PipelineStages = {
  triage: "idle",
  research: "idle",
  rca: "idle",
  actions: "idle",
};

export default function WarRoomPage() {
  const [status, setStatus] = useState<ProviderStatus | null>(null);
  const [samples, setSamples] = useState<SampleIncident[]>([]);
  const [title, setTitle] = useState("");
  const [environment, setEnvironment] = useState("production-us-east");
  const [serviceName, setServiceName] = useState("nemotron-inference-worker");
  const [rawLogs, setRawLogs] = useState("");

  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [stages, setStages] = useState<PipelineStages>(INITIAL_STAGES);

  const [triage, setTriage] = useState<TriageResult | null>(null);
  const [research, setResearch] = useState<ResearchResult | null>(null);
  const [rca, setRca] = useState<RootCauseAnalysis | null>(null);
  const [actions, setActions] = useState<RemediationAction[]>([]);
  const [telemetry, setTelemetry] = useState<ProviderTelemetry | null>(null);

  const [showSettings, setShowSettings] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeChapter, setActiveChapter] = useState(0);
  const [osReducedMotion, setOsReducedMotion] = useState(false);
  const [forceMotion, setForceMotion] = useState(false);
  const storyRef = useRef<HTMLDivElement>(null);
  const [overrides, setOverrides] = useState<ApiOverrides>({
    nebius_api_key: "",
    tavily_api_key: "",
    composio_api_key: "",
    triage_model: "",
    reasoning_model: "",
  });

  const effectiveReducedMotion = osReducedMotion && !forceMotion;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setOsReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        start: 0,
        end: "max",
        scrub: 0.6,
        onUpdate: (self) => {
          const p = self.progress;
          setScrollProgress(p);
          setActiveChapter(p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3);
        },
      });
    }, storyRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const tourDone = window.localStorage.getItem("nebulasre-tour-done");
    if (!tourDone) {
      setShowTour(true);
    }

    fetch(`${API_BASE}/api/config/status`)
      .then((r) => r.json())
      .then((d: ProviderStatus) => setStatus(d))
      .catch(() => {});

    fetch(`${API_BASE}/api/incidents/samples`)
      .then((r) => r.json())
      .then((d: { samples: SampleIncident[] }) => {
        if (d.samples?.length) {
          setSamples(d.samples);
          const first = d.samples[0];
          setTitle(first.title);
          setEnvironment(first.environment);
          setServiceName(first.service_name);
          setRawLogs(first.raw_logs);
        }
      })
      .catch(() => {});
  }, []);

  const handleSelectSample = useCallback((sample: SampleIncident) => {
    setTitle(sample.title);
    setEnvironment(sample.environment);
    setServiceName(sample.service_name);
    setRawLogs(sample.raw_logs);
    setErrorMsg(null);
  }, []);

  const handleLaunch = useCallback(async () => {
    setIsRunning(true);
    setErrorMsg(null);
    setTriage(null);
    setResearch(null);
    setRca(null);
    setActions([]);
    setTelemetry(null);
    setStages({ triage: "running", research: "idle", rca: "idle", actions: "idle" });

    try {
      const resp = await fetch(`${API_BASE}/api/incidents/analyze/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          environment,
          service_name: serviceName,
          raw_logs: rawLogs,
          api_overrides: overrides,
        }),
      });

      if (!resp.ok || !resp.body) {
        throw new Error(`Backend returned HTTP ${resp.status}`);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() || "";

        for (const frame of frames) {
          const lines = frame.split("\n");
          const eventLine = lines.find((l) => l.startsWith("event: "));
          const dataLine = lines.find((l) => l.startsWith("data: "));
          if (!eventLine || !dataLine) continue;

          const eventName = eventLine.replace("event: ", "").trim();
          const payload = JSON.parse(dataLine.replace("data: ", ""));

          if (eventName === "stage_start") {
            const st = payload.stage as keyof PipelineStages;
            setStages((prev) => ({ ...prev, [st]: "running" }));
          } else if (eventName === "stage_complete") {
            const st = payload.stage as keyof PipelineStages;
            setStages((prev) => ({ ...prev, [st]: "done" }));
            if (st === "triage") setTriage(payload.data as TriageResult);
            if (st === "research") setResearch(payload.data as ResearchResult);
            if (st === "rca") {
              setRca(payload.data.rca as RootCauseAnalysis);
              setActions(payload.data.actions as RemediationAction[]);
              setStages((prev) => ({ ...prev, actions: "done" }));
            }
          } else if (eventName === "final_report") {
            const report = payload as WarRoomReport;
            setTelemetry(report.telemetry);
            setStages({
              triage: "done",
              research: "done",
              rca: "done",
              actions: "done",
            });
          }
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to connect to NebulaSRE backend."
      );
      setStages(INITIAL_STAGES);
    } finally {
      setIsRunning(false);
    }
  }, [title, environment, serviceName, rawLogs, overrides]);

  const handleExecuteAction = useCallback(
    async (action: RemediationAction, dryRun: boolean) => {
      const resp = await fetch(`${API_BASE}/api/actions/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          composio_api_key: overrides.composio_api_key || undefined,
          dry_run: dryRun,
        }),
      });
      if (resp.ok) {
        const updated = (await resp.json()) as RemediationAction;
        setActions((prev) =>
          prev.map((a) => (a.action_id === updated.action_id ? updated : a))
        );
      }
    },
    [overrides.composio_api_key]
  );

  const hasResults = Boolean(telemetry || triage || research || rca || actions.length);

  useEffect(() => {
    ScrollTrigger.refresh();
  }, [hasResults]);

  const chapterTitles = [
    "01 • Incident Telemetry",
    "02 • Agent Pipeline",
    "03 • Nemotron & Tavily RCA",
    "04 • Composio Actions",
  ];

  return (
    <MotionConfig reducedMotion={forceMotion ? "never" : "user"}>
      <div
        ref={storyRef}
        data-scroll-story
        className="relative min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(6,182,212,0.14),_transparent_55%)]"
      >
        <Ambient3DBackdrop
          scrollProgress={scrollProgress}
          activeChapter={activeChapter}
          reducedMotion={effectiveReducedMotion}
        />

        <div className="relative z-10">
          <HeaderBar
            status={status}
            overrides={overrides}
            onOpenSettings={() => setShowSettings(true)}
            onStartTour={() => setShowTour(true)}
          />

          <main className="mx-auto max-w-7xl space-y-6 px-3 py-5 sm:px-6 sm:py-6">
            {/* Compact Scroll-Story Chapter Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-panel)] bg-[var(--bg-panel)] px-3.5 py-2 backdrop-blur-md">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                {chapterTitles.map((label, idx) => (
                  <span
                    key={label}
                    className={`rounded-md px-2 py-0.5 font-medium transition ${
                      idx === activeChapter
                        ? "bg-cyan-500/15 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    {label}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                {osReducedMotion && (
                  <button
                    type="button"
                    onClick={() => setForceMotion((v) => !v)}
                    className={`rounded-md border px-2.5 py-0.5 text-[11px] font-medium transition ${
                      forceMotion
                        ? "border-cyan-500/40 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                        : "border-amber-500/50 bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:bg-amber-500/20 dark:text-amber-200"
                    }`}
                  >
                    {forceMotion ? "3D Motion: On" : "3D Paused (OS Reduced Motion) — Click to Enable"}
                  </button>
                )}
                <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                  Scroll {Math.round(scrollProgress * 100)}%
                </span>
              </div>
            </div>

            <StudioCard3D reducedMotion={effectiveReducedMotion}>
              <IncidentInput
                samples={samples}
                title={title}
                environment={environment}
                serviceName={serviceName}
                rawLogs={rawLogs}
                isRunning={isRunning}
                onTitleChange={setTitle}
                onEnvironmentChange={setEnvironment}
                onServiceNameChange={setServiceName}
                onRawLogsChange={setRawLogs}
                onSelectSample={handleSelectSample}
                onSubmit={handleLaunch}
              />
            </StudioCard3D>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-200"
              >
                <strong>Error:</strong> {errorMsg} — Make sure the FastAPI backend is running on{" "}
                <code className="font-mono">{API_BASE}</code>.
              </div>
            )}

            <StudioCard3D reducedMotion={effectiveReducedMotion}>
              <PipelineTimeline stages={stages} />
            </StudioCard3D>

            <div data-tour="workspace-results" className="space-y-6">
              {!hasResults ? (
                <StudioCard3D reducedMotion={effectiveReducedMotion}>
                  <section className="glass-panel rounded-2xl p-6 text-center">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15">
                      <Sparkles className="h-5 w-5 text-cyan-500" />
                    </div>
                    <h2 className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                      War-Room Ready for Triage
                    </h2>
                    <p className="mx-auto mt-1 max-w-xl text-xs text-[var(--text-muted)]">
                      Select an incident scenario or paste your own logs above, then click{" "}
                      <strong>Launch War-Room</strong> to stream telemetry, Tavily CVE intelligence,
                      NVIDIA Nemotron RCA, and Composio remediation actions.
                    </p>
                  </section>
                </StudioCard3D>
              ) : (
                <div className="space-y-6">
                  <StudioCard3D reducedMotion={effectiveReducedMotion}>
                    <TelemetryDrawer telemetry={telemetry} />
                  </StudioCard3D>
                  <StudioCard3D reducedMotion={effectiveReducedMotion}>
                    <RcaReport triage={triage} research={research} rca={rca} />
                  </StudioCard3D>
                  <StudioCard3D reducedMotion={effectiveReducedMotion}>
                    <ActionCenter actions={actions} onExecute={handleExecuteAction} />
                  </StudioCard3D>
                </div>
              )}
            </div>
          </main>

          <footer
            style={{ backgroundColor: "var(--bg-header)" }}
            className="mt-8 border-t border-[var(--border-panel)] px-4 py-4 text-center text-xs font-medium text-[var(--text-secondary)] backdrop-blur-md sm:px-6"
          >
            NebulaSRE • Open-Source MIT License • Powered by Nebius Token Factory, NVIDIA Nemotron, Tavily & Composio
          </footer>
        </div>

        <ByokModal
          isOpen={showSettings}
          overrides={overrides}
          onChange={setOverrides}
          onClose={() => setShowSettings(false)}
        />

        <GuidedTour isOpen={showTour} onClose={() => setShowTour(false)} />
      </div>
    </MotionConfig>
  );
}

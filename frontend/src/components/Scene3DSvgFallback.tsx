"use client";

interface Scene3DSvgFallbackProps {
  activeChapter?: number;
  reducedMotion?: boolean;
}

const CHAPTERS = [
  { label: "01 • GPU Log Ingest", color: "#06b6d4" },
  { label: "02 • Tavily Research", color: "#38bdf8" },
  { label: "03 • Nemotron RCA", color: "#10b981" },
  { label: "04 • Composio Actions", color: "#818cf8" },
];

export function Scene3DSvgFallback({
  activeChapter = 0,
  reducedMotion = false,
}: Scene3DSvgFallbackProps) {
  const current = CHAPTERS[activeChapter] || CHAPTERS[0];

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-panel)] bg-slate-950/90 p-4">
      <svg
        viewBox="0 0 360 180"
        className="h-full max-h-44 w-full"
        role="img"
        aria-label="NebulaSRE 3D Architecture Diagram"
      >
        <defs>
          <linearGradient id="studioGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        {/* Grounded isometric studio plinth */}
        <polygon
          points="180,148 310,108 180,68 50,108"
          fill="url(#studioGrad)"
          stroke="#334155"
          strokeWidth="1.2"
        />
        {/* 4 Low-poly isometric stage boxes */}
        {CHAPTERS.map((ch, idx) => {
          const x = 92 + idx * 58;
          const y = 74 + (idx % 2 === 0 ? 0 : -10);
          const isActive = idx === activeChapter;
          return (
            <g key={ch.label}>
              <rect
                x={x - 18}
                y={y - 18}
                width="36"
                height="36"
                rx="6"
                fill={isActive ? ch.color : "#1e293b"}
                fillOpacity={isActive ? 0.35 : 0.7}
                stroke={isActive ? ch.color : "#475569"}
                strokeWidth={isActive ? "2" : "1"}
              />
              <circle
                cx={x}
                cy={y}
                r="4"
                fill={isActive ? ch.color : "#64748b"}
              />
            </g>
          );
        })}
      </svg>

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-slate-300">
        <span className="rounded-md bg-slate-900/90 px-2 py-0.5 font-medium">
          {current.label}
        </span>
        <span className="text-slate-400">
          {reducedMotion ? "Reduced Motion (SVG)" : "Studio 3D View"}
        </span>
      </div>
    </div>
  );
}

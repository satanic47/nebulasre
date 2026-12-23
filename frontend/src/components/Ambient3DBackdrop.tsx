"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";
import { Scene3DSvgFallback } from "@/components/Scene3DSvgFallback";

interface Ambient3DBackdropProps {
  scrollProgress: number;
  activeChapter: number;
  reducedMotion: boolean;
}

const LazyWarRoom3DStage = dynamic(() => import("@/components/WarRoom3DStage"), {
  ssr: false,
  loading: () => null,
});

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function Ambient3DBackdrop({
  scrollProgress,
  activeChapter,
  reducedMotion,
}: Ambient3DBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-85"
    >
      <WebGLErrorBoundary
        fallback={
          <div className="h-full w-full opacity-35">
            <Scene3DSvgFallback activeChapter={activeChapter} reducedMotion={reducedMotion} />
          </div>
        }
      >
        <LazyWarRoom3DStage
          scrollProgress={scrollProgress}
          activeChapter={activeChapter}
          reducedMotion={reducedMotion}
        />
      </WebGLErrorBoundary>
    </div>
  );
}

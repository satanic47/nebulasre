"use client";

import { Edges } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";

export interface WarRoom3DStageProps {
  scrollProgress: number;
  activeChapter: number;
  reducedMotion: boolean;
}

const CHAPTER_COLORS = ["#06b6d4", "#38bdf8", "#10b981", "#818cf8"];

const MONOLITHS = [
  { pos: [-4.2, 1.3, -1.8] as [number, number, number], size: [1.3, 2.4, 1.1] as [number, number, number] },
  { pos: [4.3, 0.7, -2.0] as [number, number, number], size: [1.5, 1.9, 1.2] as [number, number, number] },
  { pos: [-4.0, -1.2, -1.6] as [number, number, number], size: [1.4, 2.0, 1.0] as [number, number, number] },
  { pos: [4.1, -1.9, -1.4] as [number, number, number], size: [1.5, 2.2, 1.1] as [number, number, number] },
];

function StudioEnvironment({
  scrollProgress,
  activeChapter,
  reducedMotion,
}: WarRoom3DStageProps) {
  const rigRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const idleAngle = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((state, delta) => {
    const rig = rigRef.current;
    const core = coreRef.current;
    if (!rig) return;

    if (reducedMotion) {
      rig.rotation.set(0.08, 0, 0);
      rig.position.set(0, 0, 0);
      state.camera.position.z = 6.2;
      return;
    }

    idleAngle.current += delta * 0.18;

    // Scroll-driven zoom + vertical travel + gentle mouse lean
    const targetCamZ = THREE.MathUtils.lerp(6.4, 4.7, scrollProgress);
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetCamZ, 0.05);

    const targetY = scrollProgress * 2.8;
    const targetRotY =
      (scrollProgress - 0.5) * 0.9 +
      Math.sin(idleAngle.current) * 0.14 +
      pointerRef.current.x * 0.28;
    const targetRotX = 0.08 - pointerRef.current.y * 0.16;

    rig.position.y = THREE.MathUtils.lerp(rig.position.y, targetY, 0.06);
    rig.rotation.y = THREE.MathUtils.lerp(rig.rotation.y, targetRotY, 0.06);
    rig.rotation.x = THREE.MathUtils.lerp(rig.rotation.x, targetRotX, 0.06);

    if (core) {
      core.rotation.y += delta * 0.25;
      core.rotation.x = Math.sin(idleAngle.current * 0.7) * 0.2;
    }
  });

  const activeColor = CHAPTER_COLORS[activeChapter] || CHAPTER_COLORS[0];

  return (
    <group ref={rigRef}>
      {/* Perspective Studio Grid Floor */}
      <gridHelper args={[18, 22, "#1e293b", "#0f172a"]} position={[0, -3.4, -2.0]} />

      {/* Central Low-Poly Sculpted AI Core */}
      <mesh ref={coreRef} position={[0, -0.4, -3.4]}>
        <icosahedronGeometry args={[1.45, 0]} />
        <meshStandardMaterial
          color="#0c1729"
          roughness={0.35}
          metalness={0.55}
          emissive={activeColor}
          emissiveIntensity={0.22}
        />
        <Edges threshold={15} color={activeColor} />
      </mesh>

      {/* Architectural 3D Monolith Pillars */}
      {MONOLITHS.map((m, idx) => {
        const isActive = idx === activeChapter;
        const col = CHAPTER_COLORS[idx] || "#06b6d4";
        return (
          <mesh key={idx} position={m.pos}>
            <boxGeometry args={m.size} />
            <meshStandardMaterial
              color={isActive ? "#111f36" : "#0b1322"}
              roughness={0.45}
              metalness={0.4}
              emissive={isActive ? col : "#000000"}
              emissiveIntensity={isActive ? 0.2 : 0}
            />
            <Edges threshold={15} color={isActive ? col : "#263449"} />
          </mesh>
        );
      })}
    </group>
  );
}

export default function WarRoom3DStage(props: WarRoom3DStageProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.2, 6.2], fov: 44 }}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: true }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.65} />
      <directionalLight position={[5, 6, 5]} intensity={1.2} color="#f8fafc" />
      <directionalLight position={[-5, 2, -2]} intensity={0.6} color="#06b6d4" />
      <StudioEnvironment {...props} />
    </Canvas>
  );
}

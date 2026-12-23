"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Points, PointMaterial } from "@react-three/drei";
import { useState, useRef, Suspense, useEffect } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "@/contexts/ThemeContext";

function Starfield({
  color,
  speedMultiplier = 1,
  mouseRef,
}: {
  color: string;
  speedMultiplier?: number;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ref = useRef<any>(null);

  // Lightweight 1,200-point starfield; GPU handles transforms with zero per-frame buffer uploads
  const [sphere] = useState(() => {
    const count = 1200;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 1.5 * Math.cbrt(Math.random());
      const theta = Math.random() * 2 * Math.PI;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    return positions;
  });

  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.rotation.z -= (delta / 18) * speedMultiplier;

    const targetX = mouseRef.current.y * 0.14;
    const targetY = mouseRef.current.x * 0.14;
    ref.current.rotation.x += (targetX - ref.current.rotation.x) * Math.min(delta * 2, 0.1);
    ref.current.rotation.y += (targetY - ref.current.rotation.y) * Math.min(delta * 2, 0.1);
  });

  return (
    <group rotation={[0, 0, Math.PI / 4]}>
      <Points ref={ref} positions={sphere} stride={3} frustumCulled={false}>
        <PointMaterial
          transparent
          color={color}
          size={0.006}
          sizeAttenuation={true}
          depthWrite={false}
        />
      </Points>
    </group>
  );
}

export default function CanvasBg() {
  const pathname = usePathname();
  const { theme } = useTheme();
  const mouseRef = useRef({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);

    let rafId = 0;
    let pendingEvent: MouseEvent | null = null;

    const flushMouse = () => {
      rafId = 0;
      if (!pendingEvent) return;
      const e = pendingEvent;
      pendingEvent = null;
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
      document.documentElement.style.setProperty("--mouse-x", `${e.clientX}px`);
      document.documentElement.style.setProperty("--mouse-y", `${e.clientY}px`);
    };

    const handleMouseMove = (e: MouseEvent) => {
      pendingEvent = e;
      if (!rafId) {
        rafId = window.requestAnimationFrame(flushMouse);
      }
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => {
      mq.removeEventListener("change", onChange);
      window.removeEventListener("mousemove", handleMouseMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  if (reducedMotion || pathname?.startsWith("/3dportfolio")) {
    return null;
  }

  return (
    <>
      {theme === "neon" ? (
        <div className="fixed inset-0 z-0 pointer-events-none transition-opacity duration-500" style={{ opacity: 0.55 }}>
          <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 1] }}>
            <Suspense fallback={null}>
              <Starfield color="#00ff88" speedMultiplier={1} mouseRef={mouseRef} />
              <Starfield color="#ff00ff" speedMultiplier={-0.8} mouseRef={mouseRef} />
            </Suspense>
          </Canvas>
        </div>
      ) : (
        (() => {
          const themeConfig = {
            dark: { color: "#4f46e5", opacity: 0.35 },
            light: { color: "#4f46e5", opacity: 0.45 },
            "light-neon": { color: "#00f2ff", opacity: 0.5 },
          };
          const config = themeConfig[theme] || themeConfig.dark;

          return (
            <div
              className="fixed inset-0 z-0 pointer-events-none transition-opacity duration-500"
              style={{ opacity: config.opacity }}
            >
              <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 1] }}>
                <Suspense fallback={null}>
                  <Starfield color={config.color} mouseRef={mouseRef} />
                </Suspense>
              </Canvas>
            </div>
          );
        })()
      )}
    </>
  );
}

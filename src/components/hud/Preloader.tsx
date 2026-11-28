"use client";

import { useEffect, useState } from "react";
import { useProgress } from "@react-three/drei";

export default function Preloader() {
  const { active, progress, loaded, total } = useProgress();
  const [dismissed, setDismissed] = useState(false);

  const normalizedProgress =
    total > 0 ? Math.min(100, Math.round(progress)) : active ? 15 : 100;
  const isComplete = !active && (total === 0 || progress >= 100);

  useEffect(() => {
    if (!isComplete) return;
    const timer = window.setTimeout(() => {
      setDismissed(true);
    }, 380);
    return () => window.clearTimeout(timer);
  }, [isComplete]);

  // Safety fallback in case cached GLTF assets complete before progress ticks.
  useEffect(() => {
    const safety = window.setTimeout(() => {
      setDismissed(true);
    }, 4500);
    return () => window.clearTimeout(safety);
  }, []);

  if (dismissed) return null;

  return (
    <div
      aria-live="polite"
      className={`fixed inset-0 z-50 flex flex-col justify-between bg-[#06070A] p-6 text-white transition-opacity duration-500 md:p-10 ${
        isComplete ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-4 font-mono text-[11px] tracking-[0.22em] text-white/70 uppercase">
        <span>ANTI CYBER // EXOSOLE SERIES-50</span>
        <span className="tabular-nums">
          ASSETS {String(loaded).padStart(2, "0")}/
          {String(Math.max(total, 4)).padStart(2, "0")}
        </span>
      </div>

      <div className="mx-auto w-full max-w-md space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="font-mono text-[10px] tracking-[0.24em] text-white/50 uppercase">
              DRACO MESH &amp; WEBP BUFFER
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[0.14em] uppercase">
              INITIALIZING STAGE
            </h2>
          </div>
          <span className="font-mono text-2xl font-semibold tabular-nums text-[#FF5A00]">
            {String(normalizedProgress).padStart(3, "0")}%
          </span>
        </div>

        <div className="h-[2px] w-full overflow-hidden bg-white/10">
          <div
            className="h-full bg-[#FF5A00] transition-[width] duration-200 ease-out"
            style={{ width: `${normalizedProgress}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-white/10 pt-4 font-mono text-[10px] tracking-[0.2em] text-white/45 uppercase">
        <span>LOCAL RUNTIME // ZERO EXTERNAL REQUESTS</span>
        <span>60FPS WEBGL PIPELINE</span>
      </div>
    </div>
  );
}

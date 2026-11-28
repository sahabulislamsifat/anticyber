"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  RenderMode,
  SHOWCASE_CONFIG,
  SNEAKERS,
  ZoneBreakdown,
} from "@/lib/sneakers";
import {
  resetViewRotation,
  selectSkuIndex,
  setInspectMode,
  setRenderMode,
  stepOrbit,
  toggleInspectMode,
  updateScrollDiscrete,
  useShowcaseStore,
} from "@/lib/showcaseStore";

gsap.registerPlugin(ScrollTrigger);

const RENDER_MODES: readonly { id: RenderMode; label: string }[] = [
  { id: "studio", label: "STUDIO PBR" },
  { id: "clay", label: "CLAY SCULPT" },
  { id: "xray", label: "X-RAY SCAN" },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

const VOID_RGB = hexToRgb(SHOWCASE_CONFIG.backdropVoid);
const MID_SLATE_RGB = hexToRgb(SHOWCASE_CONFIG.backdropMid);
const SLATE_RGB = hexToRgb(SHOWCASE_CONFIG.backdropSlate);

interface GlowProxy {
  rGlow: number;
  gGlow: number;
  bGlow: number;
  rMid: number;
  gMid: number;
  bMid: number;
  haloFade: number;
}

function smoothStep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

interface ZoneCalloutCardProps {
  zoneData: ZoneBreakdown;
  glowHex: string;
  active: boolean;
  scanReadoutRef?: React.RefObject<HTMLSpanElement | null>;
  scanBarRef?: React.RefObject<HTMLDivElement | null>;
}

function ZoneCalloutCard({
  zoneData,
  glowHex,
  active,
  scanReadoutRef,
  scanBarRef,
}: ZoneCalloutCardProps) {
  const isRight = zoneData.align === "right";

  return (
    <aside
      aria-hidden={!active}
      className={`pointer-events-none fixed inset-x-3 bottom-[96px] z-20 transition-all duration-500 ease-out md:inset-x-auto md:bottom-auto md:top-[52%] md:w-[300px] md:-translate-y-1/2 lg:w-[320px] ${
        isRight ? "md:right-6 lg:right-10" : "md:left-6 lg:left-10"
      } ${
        active
          ? "translate-y-0 opacity-100 md:translate-y-[-50%]"
          : "translate-y-4 opacity-0 md:translate-y-[-46%]"
      }`}
    >
      <div
        className={`relative max-h-[38vh] overflow-y-auto border border-white/12 bg-[#101318]/55 p-3 shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl md:max-h-none md:overflow-visible md:p-4 lg:p-5 ${
          active ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        {/* 6px L-shaped corner registration brackets in active SKU accent */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 h-1.5 w-1.5 border-t-2 border-l-2"
          style={{ borderColor: glowHex }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-1.5 w-1.5 border-t-2 border-r-2"
          style={{ borderColor: glowHex }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-1.5 w-1.5 border-b-2 border-l-2"
          style={{ borderColor: glowHex }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 h-1.5 w-1.5 border-r-2 border-b-2"
          style={{ borderColor: glowHex }}
        />

        {/* Horizontal SVG hairline leader tick pointing toward the 3D sneaker */}
        <svg
          aria-hidden="true"
          width="36"
          height="12"
          viewBox="0 0 36 12"
          className={`pointer-events-none absolute top-1/2 hidden -translate-y-1/2 md:block ${
            isRight ? "-left-9" : "-right-9"
          }`}
        >
          {isRight ? (
            <>
              <line
                x1="36"
                y1="6"
                x2="5"
                y2="6"
                stroke={glowHex}
                strokeOpacity="0.65"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              <circle cx="3" cy="6" r="2.2" fill={glowHex} />
            </>
          ) : (
            <>
              <line
                x1="0"
                y1="6"
                x2="31"
                y2="6"
                stroke={glowHex}
                strokeOpacity="0.65"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              <circle cx="33" cy="6" r="2.2" fill={glowHex} />
            </>
          )}
        </svg>

        {/* Micro Eyebrow Tag */}
        <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-white/75 uppercase">
          <span
            className="inline-block h-1.5 w-1.5 animate-pulse rounded-full"
            style={{
              backgroundColor: glowHex,
              boxShadow: `0 0 8px ${glowHex}`,
            }}
          />
          <span>{zoneData.callout}</span>
        </div>

        {/* Crisp 2-line Display Title */}
        <h2 className="mt-1 font-display text-base leading-tight font-bold tracking-[0.05em] text-white uppercase sm:text-lg md:mt-1.5 md:text-xl md:tracking-[0.06em] lg:text-2xl">
          {zoneData.title}
        </h2>

        {/* Concise 2-line Technical Description */}
        <p className="mt-1.5 font-mono text-[11px] leading-snug text-white/65 md:mt-2 md:text-xs md:leading-relaxed">
          {zoneData.summary}
        </p>

        {/* 3-row Hairline-Divided Monospace Telemetry Table */}
        <dl className="mt-2.5 divide-y divide-white/10 border-t border-white/10 font-mono text-[10px] md:mt-3.5 md:text-[11px]">
          {zoneData.specs.map((spec) => (
            <div
              key={spec.label}
              className="flex items-center justify-between gap-2 py-1 md:gap-3 md:py-1.5"
            >
              <dt className="tracking-[0.12em] text-white/48 uppercase md:tracking-[0.14em]">
                {spec.label}
              </dt>
              <dd className="text-right font-medium text-white/92">
                {spec.value}
              </dd>
            </div>
          ))}
        </dl>

        {/* Slim 2px Animated Accent Progress Bar */}
        <div className="mt-2 border-t border-white/10 pt-2 font-mono text-[10px] md:mt-3 md:pt-2.5">
          <div className="flex items-center justify-between text-white/60">
            <span className="tracking-[0.18em] uppercase">
              {zoneData.barLabel}
            </span>
            {zoneData.zone === 3 ? (
              <span ref={scanReadoutRef} className="tabular-nums text-white">
                000%
              </span>
            ) : (
              <span className="tabular-nums text-white">
                {String(zoneData.barPercent).padStart(3, "0")}%
              </span>
            )}
          </div>
          <div className="mt-1.5 h-[2px] w-full overflow-hidden bg-white/10">
            {zoneData.zone === 3 ? (
              <div
                ref={scanBarRef}
                className="h-full transition-none"
                style={{ width: "0%", backgroundColor: glowHex }}
              />
            ) : (
              <div
                className="h-full transition-all duration-700 ease-out"
                style={{
                  width: active ? `${zoneData.barPercent}%` : "0%",
                  backgroundColor: glowHex,
                }}
              />
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}

export default function ShowcaseOverlay() {
  const activeIndex = useShowcaseStore((s) => s.activeIndex);
  const renderMode = useShowcaseStore((s) => s.renderMode);
  const isInspectMode = useShowcaseStore((s) => s.isInspectMode);
  const act = useShowcaseStore((s) => s.act);
  const activeZone = useShowcaseStore((s) => s.activeZone);
  const hasUserRotated = useShowcaseStore((s) => s.hasUserRotated);

  const activeSku = SNEAKERS[activeIndex];

  const backdropRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const watermarkRef = useRef<HTMLDivElement>(null);
  const crosshairRef = useRef<HTMLDivElement>(null);
  const scanReadoutRef = useRef<HTMLSpanElement>(null);
  const scanBarRef = useRef<HTMLDivElement>(null);
  const scrollMeterRef = useRef<HTMLDivElement>(null);

  const initialGlowRgb = hexToRgb(SNEAKERS[0].stageGlow);
  const initialMidRgb = hexToRgb(SNEAKERS[0].stageMid);
  const glowProxyRef = useRef<GlowProxy>({
    rGlow: initialGlowRgb[0],
    gGlow: initialGlowRgb[1],
    bGlow: initialGlowRgb[2],
    rMid: initialMidRgb[0],
    gMid: initialMidRgb[1],
    bMid: initialMidRgb[2],
    haloFade: 1,
  });

  const renderSpotlight = useRef(() => {
    if (!spotlightRef.current) return;
    const p = glowProxyRef.current;
    // Act 1: 36% stageGlow -> 24% stageMid -> 0% void
    // Act 2: fades smoothly down to a subtle 14% accent halo behind watermark
    const alphaGlow = 0.14 + 0.22 * p.haloFade;
    const alphaMid = 0.06 + 0.18 * p.haloFade;
    spotlightRef.current.style.backgroundImage = `radial-gradient(ellipse 46% 52% at 50% 46%, rgba(${Math.round(p.rGlow)}, ${Math.round(p.gGlow)}, ${Math.round(p.bGlow)}, ${alphaGlow.toFixed(3)}) 0%, rgba(${Math.round(p.rMid)}, ${Math.round(p.gMid)}, ${Math.round(p.bMid)}, ${alphaMid.toFixed(3)}) 42%, rgba(6,7,10,0) 76%)`;
  });

  // Smoothly crossfade studio spotlight color over ~750ms when active SKU changes.
  useEffect(() => {
    const [rGlow, gGlow, bGlow] = hexToRgb(activeSku.stageGlow);
    const [rMid, gMid, bMid] = hexToRgb(activeSku.stageMid);
    const tween = gsap.to(glowProxyRef.current, {
      rGlow,
      gGlow,
      bGlow,
      rMid,
      gMid,
      bMid,
      duration: 0.75,
      ease: "power2.inOut",
      overwrite: "auto",
      onUpdate: () => {
        renderSpotlight.current();
      },
    });
    return () => {
      tween.kill();
    };
  }, [activeSku.stageGlow, activeSku.stageMid]);

  // GSAP ScrollTrigger 5-stage choreography over the 500vh scroll track.
  useEffect(() => {
    const trackEl = document.getElementById("showcase-scroll-track");
    if (!trackEl) return;

    const applyVisualProgress = (progress: number) => {
      if (backdropRef.current) {
        let rgb: [number, number, number];
        if (progress < 0.18) {
          const t = smoothStep(0.12, 0.18, progress);
          rgb = mixRgb(VOID_RGB, MID_SLATE_RGB, t);
        } else {
          const t = smoothStep(0.18, 0.28, progress);
          rgb = mixRgb(MID_SLATE_RGB, SLATE_RGB, t);
        }
        backdropRef.current.style.backgroundColor = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
      }

      glowProxyRef.current.haloFade = 1 - smoothStep(0.14, 0.28, progress);
      renderSpotlight.current();

      if (watermarkRef.current) {
        const wmOpacity = smoothStep(0.16, 0.28, progress);
        watermarkRef.current.style.opacity = String(wmOpacity);
        watermarkRef.current.style.transform = `translate3d(0, ${(1 - wmOpacity) * 16}px, 0)`;
      }

      if (crosshairRef.current) {
        const chOpacity = 1 - smoothStep(0.16, 0.28, progress) * 0.45;
        crosshairRef.current.style.opacity = String(chOpacity);
      }

      if (scrollMeterRef.current) {
        scrollMeterRef.current.style.height = `${Math.round(progress * 100)}%`;
      }

      const z3Scan = Math.max(0, Math.min(1, (progress - 0.64) / 0.14));
      if (scanReadoutRef.current) {
        scanReadoutRef.current.textContent = `${String(Math.round(z3Scan * 100)).padStart(3, "0")}%`;
      }
      if (scanBarRef.current) {
        scanBarRef.current.style.width = `${Math.round(z3Scan * 100)}%`;
      }
    };

    const ctx = gsap.context(() => {
      const scrollProxy = { progress: 0 };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: trackEl,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.2,
        },
      });

      tl.to(scrollProxy, {
        progress: 1,
        duration: 1,
        ease: "none",
        onUpdate: () => {
          updateScrollDiscrete(scrollProxy.progress);
          applyVisualProgress(scrollProxy.progress);
        },
      });

      applyVisualProgress(0);
    }, trackEl);

    return () => {
      ctx.revert();
    };
  }, []);

  // Keyboard navigation: ArrowLeft / ArrowRight for SKU switching, Escape exits 360° Inspect.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        if (!isInspectMode) {
          e.preventDefault();
          stepOrbit(-1);
        }
      } else if (e.key === "ArrowRight") {
        if (!isInspectMode) {
          e.preventDefault();
          stepOrbit(1);
        }
      } else if (e.key === "Escape" && isInspectMode) {
        setInspectMode(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isInspectMode]);

  const scrollToTrackFraction = (fraction: number) => {
    if (isInspectMode) {
      setInspectMode(false);
    }
    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({
      top: Math.max(0, maxScroll * fraction),
      behavior: "smooth",
    });
  };

  const showZoneCard =
    !isInspectMode && (activeZone === 1 || activeZone === 2 || activeZone === 3);
  const showFinaleBar = !isInspectMode && activeZone === 4;

  return (
    <>
      {/* Layer 0: Deep Void + Color-Synced Radial Studio Spotlight -> Slate Backdrop (all pointer-events-none) */}
      <div
        ref={backdropRef}
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{ backgroundColor: SHOWCASE_CONFIG.backdropVoid }}
      >
        <div
          ref={spotlightRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(ellipse 46% 52% at 50% 46%, rgba(${initialGlowRgb[0]}, ${initialGlowRgb[1]}, ${initialGlowRgb[2]}, 0.36) 0%, rgba(${initialMidRgb[0]}, ${initialMidRgb[1]}, ${initialMidRgb[2]}, 0.24) 42%, rgba(6,7,10,0) 76%)`,
          }}
        />
        <div
          ref={crosshairRef}
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        >
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[rgba(255,255,255,0.08)]" />
          <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[rgba(255,255,255,0.08)]" />
          <div className="pointer-events-none absolute top-1/2 left-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 border border-white/15" />
          <div
            className="pointer-events-none absolute top-1/2 left-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ backgroundColor: activeSku.glowHex }}
          />
        </div>

        <div
          ref={watermarkRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 flex-col items-center justify-center opacity-0 select-none"
        >
          <p className="w-full text-center font-display text-[13vw] leading-[0.82] font-extrabold tracking-[0.06em] whitespace-nowrap text-white/[0.065] uppercase">
            EXOSOLE
          </p>
          <p className="mt-2 w-full text-center font-display text-[6.4vw] leading-none font-bold tracking-[0.22em] whitespace-nowrap text-white/[0.055] uppercase">
            COLLECTION-50
          </p>
        </div>
      </div>

      {/* Layer 2: Fixed Brutalist-Cyber HUD Overlay (root is strictly pointer-events-none) */}
      <div className="pointer-events-none fixed inset-0 z-20">
        {/* Top Header: Flex bar on mobile (prevents overlap), fixed editorial corners on md+ */}
        <div className="pointer-events-none fixed inset-x-3 top-3 flex items-start justify-between gap-2 md:contents">
          {/* Top-Left Wordmark */}
          <div className="pointer-events-auto shrink-0 select-none md:fixed md:top-7 md:left-8">
            <h1 className="font-display text-xs font-extrabold tracking-[0.12em] text-white uppercase sm:text-base sm:tracking-[0.22em] md:text-xl md:tracking-[0.28em]">
              ANTI CYBER
            </h1>
            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[8px] tracking-[0.12em] text-white/60 uppercase md:mt-1 md:gap-2 md:text-[10px] md:tracking-[0.24em]">
              <span
                className="inline-block h-1.5 w-1.5 rounded-full transition-colors duration-300"
                style={{ backgroundColor: activeSku.glowHex }}
              />
              <span>EXOSOLE // SERIES-50</span>
            </div>
          </div>

          {/* Top-Center Drag 360° Micro-Hint + Reset View Button */}
          <div className="pointer-events-none fixed top-5 left-1/2 hidden -translate-x-1/2 items-center gap-2 md:top-7 lg:flex">
            <span className="border border-white/10 bg-black/30 px-3 py-1.5 font-mono text-[9px] tracking-[0.22em] text-white/55 uppercase backdrop-blur-md">
              {isInspectMode
                ? "ORBIT 360° // SCROLL TO ZOOM // ESC EXIT"
                : "DRAG 360° TO SPIN"}
            </span>
            {(hasUserRotated || isInspectMode) && (
              <button
                type="button"
                onClick={resetViewRotation}
                className="pointer-events-auto cursor-pointer border border-white/25 bg-[#101318]/75 px-2.5 py-1.5 font-mono text-[9px] tracking-[0.2em] text-white uppercase backdrop-blur-md transition-colors hover:border-white/60 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
              >
                RESET VIEW
              </button>
            )}
          </div>

          {/* Top-Right Sparse Navigation Triggers */}
          <nav
            aria-label="Showcase navigation"
            className="pointer-events-auto flex shrink-0 items-center justify-end gap-1 md:fixed md:top-7 md:right-8 md:gap-2.5"
          >
            <button
              type="button"
              onClick={() => scrollToTrackFraction(0)}
              className={`cursor-pointer border px-1.5 py-1 font-mono text-[8px] tracking-[0.06em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-2.5 sm:text-[9px] md:px-3 md:py-1.5 md:text-[10px] md:tracking-[0.18em] ${
                act === 1 && !isInspectMode
                  ? "border-white/50 bg-white/12 text-white"
                  : "border-white/15 bg-black/25 text-white/65 hover:border-white/35 hover:text-white"
              }`}
            >
              COLLECTION
            </button>
            <button
              type="button"
              onClick={() => scrollToTrackFraction(0.28)}
              className={`cursor-pointer border px-1.5 py-1 font-mono text-[8px] tracking-[0.06em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-2.5 sm:text-[9px] md:px-3 md:py-1.5 md:text-[10px] md:tracking-[0.18em] ${
                act === 2 && !isInspectMode
                  ? "border-white/50 bg-white/12 text-white"
                  : "border-white/15 bg-black/25 text-white/65 hover:border-white/35 hover:text-white"
              }`}
            >
              BREAKDOWN
            </button>
            <button
              type="button"
              aria-pressed={isInspectMode}
              onClick={toggleInspectMode}
              className="flex cursor-pointer items-center gap-1 border px-1.5 py-1 font-mono text-[8px] tracking-[0.06em] uppercase transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-2.5 sm:text-[9px] md:gap-1.5 md:px-3 md:py-1.5 md:text-[10px] md:tracking-[0.18em]"
              style={{
                borderColor: isInspectMode
                  ? activeSku.glowHex
                  : "rgba(255,255,255,0.2)",
                backgroundColor: isInspectMode
                  ? `${activeSku.glowHex}26`
                  : "rgba(0,0,0,0.28)",
                color: "#FFFFFF",
              }}
            >
              <span
                className="inline-block h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: isInspectMode
                    ? activeSku.glowHex
                    : "rgba(255,255,255,0.45)",
                }}
              />
              <span>
                {isInspectMode ? (
                  "EXIT 360°"
                ) : (
                  <>
                    360°<span className="hidden sm:inline"> INSPECT</span>
                  </>
                )}
              </span>
            </button>
          </nav>
        </div>

        {/* Mobile Reset View Pill */}
        {hasUserRotated && !isInspectMode && (
          <button
            type="button"
            onClick={resetViewRotation}
            className="pointer-events-auto fixed top-14 left-4 cursor-pointer border border-white/25 bg-[#101318]/75 px-2.5 py-1 font-mono text-[9px] tracking-[0.18em] text-white uppercase backdrop-blur-md lg:hidden"
          >
            RESET VIEW
          </button>
        )}

        {/* Redesigned Act 2 Breakdown Cards (Zones 01, 02, 03) */}
        {activeSku.zones.map((zoneData) => (
          <ZoneCalloutCard
            key={`${activeSku.id}-zone-${zoneData.zone}`}
            zoneData={zoneData}
            glowHex={activeSku.glowHex}
            active={showZoneCard && activeZone === zoneData.zone}
            scanReadoutRef={zoneData.zone === 3 ? scanReadoutRef : undefined}
            scanBarRef={zoneData.zone === 3 ? scanBarRef : undefined}
          />
        ))}

        {/* Stage 4 Finale Spec & CTA Bar (86% - 100%) */}
        <div
          aria-hidden={!showFinaleBar}
          className={`pointer-events-none fixed inset-x-3 bottom-[106px] z-20 flex justify-center transition-all duration-500 ease-out md:inset-x-4 md:bottom-22 ${
            showFinaleBar
              ? "translate-y-0 opacity-100"
              : "translate-y-3 opacity-0"
          }`}
        >
          <div
            className={`flex flex-col items-center gap-2.5 border border-white/14 bg-[#101318]/65 px-4 py-3 shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:flex-row sm:gap-6 md:px-5 md:py-3.5 ${
              showFinaleBar ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.16em] text-white/75 uppercase">
              <span className="flex items-center gap-2 text-white">
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: activeSku.glowHex }}
                />
                <span>
                  {activeSku.sku} {"//"} {activeSku.name}
                </span>
              </span>
              <span className="hidden text-white/30 sm:inline">|</span>
              <span className="hidden text-white/60 sm:inline">
                DROP 8.5MM · MASS 248G · {activeSku.polymerTag}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollToTrackFraction(0)}
                className="cursor-pointer border border-white/20 bg-white/6 px-2.5 py-1.5 font-mono text-[9px] tracking-[0.16em] text-white uppercase transition-colors hover:border-white/55 hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-white md:px-3 md:text-[10px]"
              >
                EXPLORE ALL 4 EDITIONS
              </button>
              <button
                type="button"
                onClick={toggleInspectMode}
                className="cursor-pointer border px-2.5 py-1.5 font-mono text-[9px] tracking-[0.16em] text-white uppercase transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-white md:px-3 md:text-[10px]"
                style={{
                  borderColor: activeSku.glowHex,
                  backgroundColor: `${activeSku.glowHex}2E`,
                }}
              >
                360° INSPECT
              </button>
            </div>
          </div>
        </div>

        {/* Right-Edge Vertical Scroll Progress Rail */}
        {!isInspectMode && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed top-1/2 right-4 hidden -translate-y-1/2 flex-col items-end gap-2 md:right-6 md:flex"
          >
            <span className="font-mono text-[9px] tracking-[0.2em] text-white/45 uppercase">
              {activeZone === 0
                ? "ACT-01"
                : activeZone === 4
                  ? "FINALE"
                  : `Z-0${activeZone}`}
            </span>
            <div className="h-24 w-[2px] bg-white/10">
              <div
                ref={scrollMeterRef}
                className="w-full transition-colors duration-300"
                style={{
                  height: "0%",
                  backgroundColor: activeSku.glowHex,
                }}
              />
            </div>
          </div>
        )}

        {/* Bottom Controls: Clean vertical stack on mobile, fixed editorial anchors on md+ */}
        <div className="pointer-events-none fixed inset-x-3 bottom-3 flex flex-col gap-2 md:contents">
          <div className="pointer-events-none flex items-end justify-between gap-2 md:contents">
            {/* Bottom-Left: SKU Counter & Active Colorway Readout */}
            <div className="pointer-events-auto min-w-0 select-none md:fixed md:bottom-8 md:left-8">
              <div className="flex items-baseline gap-1.5 sm:gap-2 md:gap-3">
                <span className="shrink-0 font-display text-base leading-none font-extrabold tracking-[0.04em] whitespace-nowrap tabular-nums text-white sm:text-2xl md:text-5xl">
                  {activeSku.sku}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <p className="hidden font-mono text-[10px] tracking-[0.2em] text-white/55 uppercase sm:block">
                    {activeSku.polymerTag}
                  </p>
                  <p className="truncate font-display text-[9px] font-bold tracking-[0.05em] text-white uppercase sm:text-xs md:text-base md:tracking-[0.14em]">
                    {activeSku.name}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom-Center: Compact SKU Switcher Strip (01 02 03 04 + Arrows) */}
            <div className="pointer-events-auto flex shrink-0 items-center gap-1 md:fixed md:bottom-7 md:left-1/2 md:-translate-x-1/2 md:gap-1.5">
              <button
                type="button"
                aria-label="Previous sneaker"
                onClick={() => stepOrbit(-1)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/18 bg-[#101318]/65 font-mono text-[11px] text-white backdrop-blur-md transition-all hover:border-white/55 hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-white md:h-9 md:w-11 md:text-xs"
              >
                ←
              </button>

              <div
                role="tablist"
                aria-label="Select sneaker SKU"
                className="flex items-center gap-0.5 border border-white/14 bg-[#101318]/65 p-0.5 backdrop-blur-md md:gap-1 md:p-1"
              >
                {SNEAKERS.map((item, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={`${item.sku} ${item.name}`}
                      onClick={() => selectSkuIndex(idx)}
                      className={`cursor-pointer px-1.5 py-1 font-mono text-[9px] tracking-[0.06em] tabular-nums transition-all focus-visible:outline-2 focus-visible:outline-white md:px-2.5 md:text-[10px] md:tracking-[0.12em] ${
                        selected
                          ? "bg-white/12 font-semibold text-white"
                          : "text-white/50 hover:text-white/85"
                      }`}
                      style={{
                        borderBottom: selected
                          ? `2px solid ${item.glowHex}`
                          : "2px solid transparent",
                      }}
                    >
                      {item.shortCode}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Next sneaker"
                onClick={() => stepOrbit(1)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/18 bg-[#101318]/65 font-mono text-[11px] text-white backdrop-blur-md transition-all hover:border-white/55 hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-white md:h-9 md:w-11 md:text-xs"
              >
                →
              </button>
            </div>
          </div>

          {/* Bottom-Right: Shader Render Mode Switcher Dock */}
          <div
            role="group"
            aria-label="Shader render mode"
            className="pointer-events-auto flex w-full items-center justify-between gap-0.5 border border-white/15 bg-[#101318]/70 p-1 backdrop-blur-md md:fixed md:right-8 md:bottom-7 md:w-auto md:justify-start md:gap-1"
          >
            {RENDER_MODES.map((mode) => {
              const isSelected = renderMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setRenderMode(mode.id)}
                  className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 px-2 py-1.5 font-mono text-[9px] tracking-[0.12em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-white md:flex-initial md:justify-start md:px-2.5 md:text-[10px] md:tracking-[0.16em] ${
                    isSelected
                      ? "bg-white/12 text-white"
                      : "text-white/55 hover:text-white/90"
                  }`}
                >
                  <span
                    className="inline-block h-1.5 w-1.5 rounded-full transition-colors"
                    style={{
                      backgroundColor: isSelected
                        ? activeSku.glowHex
                        : "rgba(255,255,255,0.2)",
                    }}
                  />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

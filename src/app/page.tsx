import SneakerStageClient from "@/components/canvas/SneakerStageClient";
import Preloader from "@/components/hud/Preloader";
import ShowcaseOverlay from "@/components/hud/ShowcaseOverlay";

export default function HomePage() {
  return (
    <main className="relative w-full bg-[#121316]">
      {/* Fixed Loading Telemetry, 3D WebGL Stage, and Brutalist-Cyber HUD */}
      <Preloader />
      <SneakerStageClient />
      <ShowcaseOverlay />

      {/* 500vh Pinned GSAP ScrollTrigger 5-Stage Choreography Track */}
      <div
        id="showcase-scroll-track"
        aria-label="EXOSOLE Collection-50 Scroll Choreography"
        className="pointer-events-none relative z-0 h-[500vh] w-full"
      >
        <section
          aria-label="Stage 0 Act 1 Orbital Collection Carousel"
          className="h-[90vh] w-full"
        />
        <section
          aria-label="Stage 1 Zone 01 Parametric Dorsal Cage"
          className="h-[110vh] w-full"
        />
        <section
          aria-label="Stage 2 Zone 02 Polymer Elastomer Shell"
          className="h-[120vh] w-full"
        />
        <section
          aria-label="Stage 3 Zone 03 Hollow Suspension Chassis"
          className="h-[110vh] w-full"
        />
        <section
          aria-label="Stage 4 Complete Studio Reveal Finale"
          className="h-[70vh] w-full"
        />
      </div>
    </main>
  );
}

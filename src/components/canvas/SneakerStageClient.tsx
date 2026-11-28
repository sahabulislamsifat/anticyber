"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  applyDragDelta,
  frameState,
  useShowcaseStore,
} from "@/lib/showcaseStore";

const SneakerStage = dynamic(() => import("@/components/canvas/SneakerStage"), {
  ssr: false,
});

export default function SneakerStageClient() {
  const isInspectMode = useShowcaseStore((s) => s.isInspectMode);
  const [draggingUi, setDraggingUi] = useState(false);

  const activePointerIdRef = useRef<number | null>(null);
  const lastPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const totalTravelRef = useRef(0);
  const wasDragRef = useRef(false);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (isInspectMode || activePointerIdRef.current !== e.pointerId) return;
      const dx = e.clientX - lastPosRef.current.x;
      const dy = e.clientY - lastPosRef.current.y;
      lastPosRef.current = { x: e.clientX, y: e.clientY };
      totalTravelRef.current += Math.hypot(dx, dy);
      if (totalTravelRef.current > 4) {
        wasDragRef.current = true;
      }
      applyDragDelta(dx, dy);
    };

    const endDrag = (e: PointerEvent) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      activePointerIdRef.current = null;
      frameState.isDragging = false;
      setDraggingUi(false);
      window.setTimeout(() => {
        wasDragRef.current = false;
      }, 0);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
    };
  }, [isInspectMode]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isInspectMode || e.button !== 0) return;
    activePointerIdRef.current = e.pointerId;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
    totalTravelRef.current = 0;
    wasDragRef.current = false;
    frameState.isDragging = true;
    setDraggingUi(true);
  };

  return (
    <div
      data-testid="sneaker-canvas-stage"
      onPointerDown={handlePointerDown}
      className={`pointer-events-auto fixed inset-0 z-10 touch-pan-y select-none ${
        draggingUi ? "cursor-grabbing" : "cursor-grab"
      }`}
    >
      <SneakerStage wasDragRef={wasDragRef} />
    </div>
  );
}

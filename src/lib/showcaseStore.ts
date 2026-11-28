import { useSyncExternalStore } from "react";
import { getZoneFromProgress, RenderMode, SNEAKERS, ZoneId } from "./sneakers";

export interface ShowcaseSnapshot {
  activeIndex: number;
  renderMode: RenderMode;
  isInspectMode: boolean;
  act: 1 | 2;
  activeZone: ZoneId;
  hasUserRotated: boolean;
  inspectResetTick: number;
}

export interface FrameState {
  scrollProgress: number;
  dragYaw: number;
  dragPitch: number;
  isDragging: boolean;
  inspectBlend: number;
  autoXrayMix: number;
  suppressAutoXray: boolean;
  scanProgress: number;
}

const listeners = new Set<() => void>();

let snapshot: ShowcaseSnapshot = {
  activeIndex: 0,
  renderMode: "studio",
  isInspectMode: false,
  act: 1,
  activeZone: 0,
  hasUserRotated: false,
  inspectResetTick: 0,
};

export const frameState: FrameState = {
  scrollProgress: 0,
  dragYaw: 0,
  dragPitch: 0,
  isDragging: false,
  inspectBlend: 0,
  autoXrayMix: 0,
  suppressAutoXray: false,
  scanProgress: 0,
};

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeShowcase(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getShowcaseSnapshot(): ShowcaseSnapshot {
  return snapshot;
}

export function useShowcaseStore<T>(selector: (state: ShowcaseSnapshot) => T): T {
  const current = useSyncExternalStore(
    subscribeShowcase,
    getShowcaseSnapshot,
    getShowcaseSnapshot,
  );
  return selector(current);
}

function modIndex(index: number): number {
  const count = SNEAKERS.length;
  return ((index % count) + count) % count;
}

export function stepOrbit(delta: number): void {
  const nextIndex = modIndex(snapshot.activeIndex + delta);
  if (nextIndex === snapshot.activeIndex) return;
  frameState.dragYaw = 0;
  frameState.dragPitch = 0;
  snapshot = {
    ...snapshot,
    activeIndex: nextIndex,
    hasUserRotated: false,
  };
  emitChange();
}

export function selectSkuIndex(targetIndex: number): void {
  const normalizedTarget = modIndex(targetIndex);
  if (normalizedTarget === snapshot.activeIndex) return;
  frameState.dragYaw = 0;
  frameState.dragPitch = 0;
  snapshot = {
    ...snapshot,
    activeIndex: normalizedTarget,
    hasUserRotated: false,
  };
  emitChange();
}

export function setRenderMode(renderMode: RenderMode): void {
  frameState.suppressAutoXray =
    renderMode === "studio" && snapshot.activeZone === 3;
  if (snapshot.renderMode === renderMode) return;
  snapshot = { ...snapshot, renderMode };
  emitChange();
}

export function setInspectMode(isInspectMode: boolean): void {
  if (snapshot.isInspectMode === isInspectMode) return;
  if (isInspectMode) {
    frameState.dragYaw = 0;
    frameState.dragPitch = 0;
  }
  snapshot = {
    ...snapshot,
    isInspectMode,
    hasUserRotated: false,
  };
  emitChange();
}

export function toggleInspectMode(): void {
  setInspectMode(!snapshot.isInspectMode);
}

export function applyDragDelta(deltaX: number, deltaY: number): void {
  frameState.dragYaw += deltaX * 0.0085;
  frameState.dragPitch = Math.max(
    -1.45,
    Math.min(1.45, frameState.dragPitch + deltaY * 0.0065),
  );
  const rotated =
    Math.abs(frameState.dragYaw) > 0.04 || Math.abs(frameState.dragPitch) > 0.04;
  if (snapshot.hasUserRotated !== rotated) {
    snapshot = { ...snapshot, hasUserRotated: rotated };
    emitChange();
  }
}

export function resetViewRotation(): void {
  frameState.dragYaw = 0;
  frameState.dragPitch = 0;
  snapshot = {
    ...snapshot,
    hasUserRotated: false,
    inspectResetTick: snapshot.inspectResetTick + 1,
  };
  emitChange();
}

export function updateScrollDiscrete(progress: number): void {
  frameState.scrollProgress = progress;
  const activeZone = getZoneFromProgress(progress);
  if (activeZone !== 3) {
    frameState.suppressAutoXray = false;
  }
  const act: 1 | 2 = activeZone === 0 ? 1 : 2;
  if (snapshot.activeZone === activeZone && snapshot.act === act) return;
  snapshot = {
    ...snapshot,
    act,
    activeZone,
  };
  emitChange();
}

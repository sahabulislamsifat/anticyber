"use client";

import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  DRACO_DECODER_PATH,
  SHOWCASE_CONFIG,
  SNEAKERS,
  SneakerSKU,
} from "@/lib/sneakers";
import {
  frameState,
  selectSkuIndex,
  useShowcaseStore,
} from "@/lib/showcaseStore";
import {
  createExosoleSurfaceMaterial,
  createExosoleUniforms,
  createXrayWireframeMaterial,
  ExosoleShaderUniforms,
} from "@/shaders/exosoleMaterial";

// Preload all 4 Draco + WebP models from self-hosted /draco/ decoder path.
for (const sneaker of SNEAKERS) {
  useGLTF.preload(sneaker.modelPath, DRACO_DECODER_PATH);
}

interface SneakerModelProps {
  sneaker: SneakerSKU;
  index: number;
  activeIndex: number;
  activeShoeYawRef: React.MutableRefObject<number>;
  activeShoePitchRef: React.MutableRefObject<number>;
  wasDragRef: React.MutableRefObject<boolean>;
}

interface SneakerVisualRig {
  uniforms: ExosoleShaderUniforms;
  surfaceMaterials: THREE.MeshPhysicalMaterial[];
  wireframeMeshes: THREE.Mesh[];
  wireframeMaterial: THREE.ShaderMaterial;
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  const diff = shortestAngleDiff(current, target);
  return THREE.MathUtils.damp(current, current + diff, lambda, dt);
}

function syncVisualRig(
  rig: SneakerVisualRig,
  targetClay: number,
  targetXray: number,
  scanProgress: number,
  elapsed: number,
  dt: number,
): void {
  rig.uniforms.uClayMix.value = THREE.MathUtils.damp(
    rig.uniforms.uClayMix.value,
    targetClay,
    7,
    dt,
  );
  rig.uniforms.uXrayMix.value = THREE.MathUtils.damp(
    rig.uniforms.uXrayMix.value,
    targetXray,
    7,
    dt,
  );
  rig.uniforms.uScanProgress.value = scanProgress;
  rig.uniforms.uTime.value = elapsed;

  const showWireframe = rig.uniforms.uXrayMix.value > 0.015;
  for (let i = 0; i < rig.wireframeMeshes.length; i++) {
    rig.wireframeMeshes[i].visible = showWireframe;
  }
}

export default function SneakerModel({
  sneaker,
  index,
  activeIndex,
  activeShoeYawRef,
  activeShoePitchRef,
  wasDragRef,
}: SneakerModelProps) {
  const { scene } = useGLTF(sneaker.modelPath, DRACO_DECODER_PATH);
  const renderMode = useShowcaseStore((s) => s.renderMode);
  const isInspectMode = useShowcaseStore((s) => s.isInspectMode);
  const act = useShowcaseStore((s) => s.act);

  const slotGroupRef = useRef<THREE.Group>(null);
  const pitchGroupRef = useRef<THREE.Group>(null);
  const yawGroupRef = useRef<THREE.Group>(null);
  const normalizedGroupRef = useRef<THREE.Group>(null);
  const visualRigRef = useRef<SneakerVisualRig | null>(null);

  const relSlot = ((index - activeIndex) % 4 + 4) % 4;
  const smoothScaleRef = useRef(
    relSlot === 0 ? 1.0 : relSlot === 2 ? 0.25 : 0.48,
  );

  // Pure one-time clone & bounding-box normalization inside useMemo.
  // Normalized scale & offset are passed as immutable props so SKU switches never drift.
  const { clonedScene, normScale, normOffset } = useMemo(() => {
    const clone = scene.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.set(1, 1, 1);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = SHOWCASE_CONFIG.normalizedMaxDimension / maxDim;
    const offset: [number, number, number] = [
      -center.x * scale,
      -box.min.y * scale + SHOWCASE_CONFIG.outsoleGroundY,
      -center.z * scale,
    ];

    return {
      clonedScene: clone,
      normScale: scale,
      normOffset: offset,
    };
  }, [scene]);

  // Attach isolated cloned materials & wireframe overlays per SKU instance.
  useLayoutEffect(() => {
    const root = normalizedGroupRef.current;
    if (!root) return;

    const uniforms = createExosoleUniforms(sneaker.glowHex);
    const surfaceMaterials: THREE.MeshPhysicalMaterial[] = [];
    const wireframeMaterial = createXrayWireframeMaterial(uniforms);
    const wireframeMeshes: THREE.Mesh[] = [];
    const originalMaterials = new Map<
      THREE.Mesh,
      THREE.Material | THREE.Material[]
    >();
    const sourceMeshes: THREE.Mesh[] = [];

    root.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        sourceMeshes.push(child as THREE.Mesh);
      }
    });

    for (const mesh of sourceMeshes) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      originalMaterials.set(mesh, mesh.material);

      const origMat = Array.isArray(mesh.material)
        ? mesh.material[0]
        : mesh.material;
      const upgraded = createExosoleSurfaceMaterial(
        origMat,
        uniforms,
        `${sneaker.id}-${surfaceMaterials.length}`,
      );
      mesh.material = upgraded;
      surfaceMaterials.push(upgraded);

      const wireMesh = new THREE.Mesh(mesh.geometry, wireframeMaterial);
      wireMesh.name = `${mesh.name || "exosole"}-wireframe`;
      wireMesh.castShadow = false;
      wireMesh.receiveShadow = false;
      wireMesh.visible = false;
      mesh.add(wireMesh);
      wireframeMeshes.push(wireMesh);
    }

    visualRigRef.current = {
      uniforms,
      surfaceMaterials,
      wireframeMeshes,
      wireframeMaterial,
    };

    return () => {
      visualRigRef.current = null;
      for (const wire of wireframeMeshes) {
        wire.removeFromParent();
      }
      for (const [mesh, orig] of originalMaterials.entries()) {
        mesh.material = orig;
      }
      for (const mat of surfaceMaterials) {
        mat.dispose();
      }
      wireframeMaterial.dispose();
    };
  }, [clonedScene, sneaker.glowHex, sneaker.id]);

  // Set initial resting transform immediately on mount so frame 0 has no snap.
  useLayoutEffect(() => {
    const slot = slotGroupRef.current;
    if (!slot) return;
    if (relSlot === 0) {
      slot.position.set(0, 0.05, 0);
      slot.scale.setScalar(1.0);
    } else if (relSlot === 3) {
      slot.position.set(-2.35, 0.08, -1.65);
      slot.scale.setScalar(0.48);
    } else if (relSlot === 1) {
      slot.position.set(2.35, 0.08, -1.65);
      slot.scale.setScalar(0.48);
    } else {
      slot.position.set(0, 0.1, -3.4);
      slot.scale.setScalar(0.25);
      slot.visible = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFlankClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      if (wasDragRef.current) return;
      if (!isInspectMode && act === 1 && (relSlot === 1 || relSlot === 3)) {
        e.stopPropagation();
        selectSkuIndex(index);
      }
    },
    [act, index, isInspectMode, relSlot, wasDragRef],
  );

  const handlePointerOver = useCallback(() => {
    if (!isInspectMode && act === 1 && (relSlot === 1 || relSlot === 3)) {
      document.body.style.cursor = "pointer";
    }
  }, [act, isInspectMode, relSlot]);

  const handlePointerOut = useCallback(() => {
    if (document.body.style.cursor === "pointer") {
      document.body.style.cursor = "";
    }
  }, []);

  useFrame((state, delta) => {
    const slot = slotGroupRef.current;
    const pitchGroup = pitchGroupRef.current;
    const yawGroup = yawGroupRef.current;
    const rig = visualRigRef.current;
    if (!slot || !pitchGroup || !yawGroup || !rig) return;

    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;
    const rel = ((index - activeIndex) % 4 + 4) % 4;
    const isCurrent = rel === 0;

    // 1. Slot-based orbital carousel layout:
    // rel=0 -> Center, rel=3 -> Left Flank, rel=1 -> Right Flank, rel=2 -> Rear Hidden.
    let tx = 0;
    let ty = 0.05;
    let tz = 0;
    let tScale = 1.0;
    let tYaw = 0;
    let tPitch = 0;

    if (rel === 0) {
      tx = 0;
      ty = 0.05;
      tz = 0;
      tScale = 1.0;
      tYaw = isInspectMode ? 0.28 : activeShoeYawRef.current + frameState.dragYaw;
      tPitch = isInspectMode ? 0 : activeShoePitchRef.current + frameState.dragPitch;
    } else if (rel === 3) {
      tx = -2.35;
      ty = 0.08;
      tz = -1.65;
      tScale = 0.48;
      tYaw = 0.55;
    } else if (rel === 1) {
      tx = 2.35;
      ty = 0.08;
      tz = -1.65;
      tScale = 0.48;
      tYaw = -0.55;
    } else {
      tx = 0;
      ty = 0.1;
      tz = -3.4;
      tScale = 0.25;
      tYaw = Math.PI;
    }

    // Smoothly glide flanking shoes outward and scale to 0 in Act 2 or 360° Inspect.
    const act2Hide = THREE.MathUtils.smoothstep(frameState.scrollProgress, 0.14, 0.25);
    const nonActiveHide = Math.max(act2Hide, frameState.inspectBlend);

    if (!isCurrent) {
      tScale *= 1 - nonActiveHide;
      tx *= 1 + nonActiveHide * 0.4;
      tz -= nonActiveHide * 1.4;
    }

    // Subtle idle levitation in Act 1 / Finale when not actively dragging.
    const hoverWeight = isCurrent
      ? (1 - frameState.inspectBlend) * (frameState.isDragging ? 0.15 : 1)
      : 1 - nonActiveHide;
    const hoverY = isCurrent
      ? Math.sin(elapsed * 1.45) * 0.024 * hoverWeight
      : Math.sin(elapsed * 1.15 + index * 1.3) * 0.012 * hoverWeight;

    slot.position.x = THREE.MathUtils.damp(slot.position.x, tx, 8, dt);
    slot.position.y = THREE.MathUtils.damp(slot.position.y, ty + hoverY, 8, dt);
    slot.position.z = THREE.MathUtils.damp(slot.position.z, tz, 8, dt);

    smoothScaleRef.current = THREE.MathUtils.damp(
      smoothScaleRef.current,
      tScale,
      8.5,
      dt,
    );

    const hiddenRear =
      rel === 2 &&
      slot.position.z < -2.65 &&
      Math.abs(slot.position.x) < 0.45 &&
      smoothScaleRef.current < 0.29;
    const visible = smoothScaleRef.current > 0.02 && !hiddenRear;
    slot.visible = visible;
    if (!visible) return;

    slot.scale.setScalar(smoothScaleRef.current);

    // Apply pitch cleanly around viewing horizontal axis, yaw around vertical axis.
    yawGroup.rotation.y = dampAngle(yawGroup.rotation.y, tYaw, 9, dt);
    pitchGroup.rotation.x = THREE.MathUtils.damp(
      pitchGroup.rotation.x,
      tPitch,
      9,
      dt,
    );

    // 2. Shader uniforms (studio, clay sculpt, x-ray scanline pass).
    const targetClay = renderMode === "clay" ? 1 : 0;
    const targetXray =
      renderMode === "xray"
        ? 1
        : renderMode === "clay"
          ? 0
          : isCurrent && !isInspectMode && !frameState.suppressAutoXray
            ? frameState.autoXrayMix
            : 0;

    syncVisualRig(
      rig,
      targetClay,
      targetXray,
      frameState.scanProgress,
      elapsed,
      dt,
    );
  });

  return (
    <group
      ref={slotGroupRef}
      onClick={handleFlankClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      <group ref={pitchGroupRef}>
        <group ref={yawGroupRef}>
          <group
            ref={normalizedGroupRef}
            scale={normScale}
            position={normOffset}
          >
            <primitive object={clonedScene} />
          </group>
        </group>
      </group>
    </group>
  );
}

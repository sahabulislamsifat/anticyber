"use client";

import { type ComponentRef, Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  OrbitControls,
} from "@react-three/drei";
import * as THREE from "three";
import { SHOWCASE_CONFIG, SNEAKERS, STAGE_WAYPOINTS } from "@/lib/sneakers";
import { frameState, useShowcaseStore } from "@/lib/showcaseStore";
import SneakerModel from "./SneakerModel";

interface StageSample {
  camPos: THREE.Vector3;
  camTarget: THREE.Vector3;
  shoeYaw: number;
  shoePitch: number;
  autoXrayMix: number;
  scanProgress: number;
  finaleMix: number;
}

const POS_S0 = new THREE.Vector3(...STAGE_WAYPOINTS[0].pos);
const TGT_S0 = new THREE.Vector3(...STAGE_WAYPOINTS[0].target);
const POS_S1 = new THREE.Vector3(...STAGE_WAYPOINTS[1].pos);
const TGT_S1 = new THREE.Vector3(...STAGE_WAYPOINTS[1].target);
const POS_S2 = new THREE.Vector3(...STAGE_WAYPOINTS[2].pos);
const TGT_S2 = new THREE.Vector3(...STAGE_WAYPOINTS[2].target);
const POS_S3 = new THREE.Vector3(...STAGE_WAYPOINTS[3].pos);
const TGT_S3 = new THREE.Vector3(...STAGE_WAYPOINTS[3].target);
const POS_S4 = new THREE.Vector3(...STAGE_WAYPOINTS[4].pos);
const TGT_S4 = new THREE.Vector3(...STAGE_WAYPOINTS[4].target);

const VOID_FOG_COLOR = new THREE.Color(SHOWCASE_CONFIG.backdropVoid);
const SLATE_FOG_COLOR = new THREE.Color(SHOWCASE_CONFIG.backdropSlate);

function smoothRange(x: number, edge0: number, edge1: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function sampleFiveStageScroll(progress: number, out: StageSample): void {
  const w1 = smoothRange(progress, 0.14, 0.23);
  const w2 = smoothRange(progress, 0.38, 0.47);
  const w3 = smoothRange(progress, 0.61, 0.70);
  const w4 = smoothRange(progress, 0.83, 0.91);

  out.camPos.copy(POS_S0).lerp(POS_S1, w1);
  out.camTarget.copy(TGT_S0).lerp(TGT_S1, w1);
  let yaw = THREE.MathUtils.lerp(
    STAGE_WAYPOINTS[0].shoeYaw,
    STAGE_WAYPOINTS[1].shoeYaw,
    w1,
  );
  let pitch = THREE.MathUtils.lerp(
    STAGE_WAYPOINTS[0].shoePitch,
    STAGE_WAYPOINTS[1].shoePitch,
    w1,
  );

  out.camPos.lerp(POS_S2, w2);
  out.camTarget.lerp(TGT_S2, w2);
  yaw = THREE.MathUtils.lerp(yaw, STAGE_WAYPOINTS[2].shoeYaw, w2);
  pitch = THREE.MathUtils.lerp(pitch, STAGE_WAYPOINTS[2].shoePitch, w2);

  out.camPos.lerp(POS_S3, w3);
  out.camTarget.lerp(TGT_S3, w3);
  yaw = THREE.MathUtils.lerp(yaw, STAGE_WAYPOINTS[3].shoeYaw, w3);
  pitch = THREE.MathUtils.lerp(pitch, STAGE_WAYPOINTS[3].shoePitch, w3);

  out.camPos.lerp(POS_S4, w4);
  out.camTarget.lerp(TGT_S4, w4);
  yaw = THREE.MathUtils.lerp(yaw, STAGE_WAYPOINTS[4].shoeYaw, w4);
  pitch = THREE.MathUtils.lerp(pitch, STAGE_WAYPOINTS[4].shoePitch, w4);

  out.shoeYaw = yaw;
  out.shoePitch = pitch;
  out.finaleMix = w4;

  const xrayIn = smoothRange(progress, 0.63, 0.70);
  const xrayOut = 1 - smoothRange(progress, 0.83, 0.90);
  out.autoXrayMix = xrayIn * xrayOut;
  out.scanProgress = THREE.MathUtils.clamp((progress - 0.64) / 0.14, 0, 1);
}

interface AtmosphereTargets {
  fog: THREE.Fog | null;
  reflector: ComponentRef<typeof MeshReflectorMaterial> | null;
  bounceLight: THREE.PointLight | null;
  rearStreakLight: THREE.PointLight | null;
  rimLightformer: THREE.Mesh | null;
  floorLightformer: THREE.Mesh | null;
  currentGlow: THREE.Color;
  targetGlow: THREE.Color;
  currentMid: THREE.Color;
  targetMid: THREE.Color;
}

function syncStageAtmosphere(
  atmo: AtmosphereTargets,
  scrollProgress: number,
  finaleMix: number,
  dt: number,
): void {
  const colorLerp = 1 - Math.exp(-5.0 * dt);
  atmo.currentGlow.lerp(atmo.targetGlow, colorLerp);
  atmo.currentMid.lerp(atmo.targetMid, colorLerp);

  const act2Mix = smoothRange(scrollProgress, 0.14, 0.28);

  // 1. Soft floor bounce light + rear vertical streak light
  if (atmo.bounceLight) {
    atmo.bounceLight.color.copy(atmo.currentGlow);
    atmo.bounceLight.intensity = THREE.MathUtils.lerp(0.85, 0.35, act2Mix);
  }
  if (atmo.rearStreakLight) {
    atmo.rearStreakLight.color.copy(atmo.currentGlow);
    atmo.rearStreakLight.intensity = THREE.MathUtils.lerp(2.1, 0.9, act2Mix);
  }

  // 2. Dynamic Environment Lightformers (rear rim + floor bounce)
  if (atmo.rimLightformer) {
    const mat = atmo.rimLightformer.material as THREE.MeshBasicMaterial;
    if (mat?.color) {
      mat.color.copy(atmo.currentGlow).multiplyScalar(2.1);
    }
  }
  if (atmo.floorLightformer) {
    const mat = atmo.floorLightformer.material as THREE.MeshBasicMaterial;
    if (mat?.color) {
      mat.color.copy(atmo.currentMid).multiplyScalar(0.95);
    }
  }

  // 3. Radial floor fog (Act 1 #06070A 6.5..14 -> Act 2 Slate #32383E)
  if (atmo.fog) {
    atmo.fog.color.copy(VOID_FOG_COLOR).lerp(SLATE_FOG_COLOR, act2Mix);
    atmo.fog.near = THREE.MathUtils.lerp(6.5, 9.0, act2Mix);
    atmo.fog.far = THREE.MathUtils.lerp(14.0, 18.0, act2Mix);
  }

  // 4. Satin reflective floor opacity (strong in Act 1, subtle in Act 2 cards, restored in Finale)
  if (atmo.reflector) {
    const targetOpacity =
      0.92 * (1 - act2Mix) + 0.16 * act2Mix * (1 - finaleMix) + 0.56 * finaleMix;
    atmo.reflector.opacity = THREE.MathUtils.damp(
      atmo.reflector.opacity,
      targetOpacity,
      6,
      dt,
    );
  }
}

function createRadialFloorAlphaMap(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, "#ffffff");
    grad.addColorStop(0.45, "#e0e0e0");
    grad.addColorStop(0.72, "#6a6a6a");
    grad.addColorStop(0.92, "#151515");
    grad.addColorStop(1.0, "#000000");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface StageRigProps {
  wasDragRef: React.MutableRefObject<boolean>;
}

function StageRig({ wasDragRef }: StageRigProps) {
  const activeIndex = useShowcaseStore((s) => s.activeIndex);
  const isInspectMode = useShowcaseStore((s) => s.isInspectMode);
  const inspectResetTick = useShowcaseStore((s) => s.inspectResetTick);

  const { camera, size } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const reflectorRef = useRef<ComponentRef<typeof MeshReflectorMaterial>>(null);
  const bounceLightRef = useRef<THREE.PointLight>(null);
  const rearStreakLightRef = useRef<THREE.PointLight>(null);
  const rimLightformerRef = useRef<THREE.Mesh>(null);
  const floorLightformerRef = useRef<THREE.Mesh>(null);

  const floorAlphaMap = useMemo(() => createRadialFloorAlphaMap(), []);

  useEffect(() => {
    return () => {
      floorAlphaMap.dispose();
    };
  }, [floorAlphaMap]);

  const atmoColorsRef = useRef({
    currentGlow: new THREE.Color(SNEAKERS[0].stageGlow),
    targetGlow: new THREE.Color(SNEAKERS[0].stageGlow),
    currentMid: new THREE.Color(SNEAKERS[0].stageMid),
    targetMid: new THREE.Color(SNEAKERS[0].stageMid),
  });

  const activeSku = SNEAKERS[activeIndex];

  useEffect(() => {
    atmoColorsRef.current.targetGlow.set(activeSku.stageGlow);
    atmoColorsRef.current.targetMid.set(activeSku.stageMid);
  }, [activeSku.stageGlow, activeSku.stageMid]);

  const activeShoeYawRef = useRef(STAGE_WAYPOINTS[0].shoeYaw);
  const activeShoePitchRef = useRef(STAGE_WAYPOINTS[0].shoePitch);
  const turntableAngleRef = useRef(0);
  const currentLookAtRef = useRef(new THREE.Vector3(...STAGE_WAYPOINTS[0].target));
  const sampledRef = useRef<StageSample>({
    camPos: new THREE.Vector3(...STAGE_WAYPOINTS[0].pos),
    camTarget: new THREE.Vector3(...STAGE_WAYPOINTS[0].target),
    shoeYaw: STAGE_WAYPOINTS[0].shoeYaw,
    shoePitch: STAGE_WAYPOINTS[0].shoePitch,
    autoXrayMix: 0,
    scanProgress: 0,
    finaleMix: 0,
  });
  const prevInspectRef = useRef(false);

  useEffect(() => {
    if (isInspectMode && !prevInspectRef.current) {
      const ctrl = controlsRef.current;
      camera.position.set(0, 0.3, 4.35);
      if (ctrl) {
        ctrl.target.set(0, 0, 0);
        ctrl.update();
      }
    }
    prevInspectRef.current = isInspectMode;
  }, [camera, isInspectMode]);

  useEffect(() => {
    if (!isInspectMode || inspectResetTick === 0) return;
    const ctrl = controlsRef.current;
    camera.position.set(0, 0.3, 4.35);
    if (ctrl) {
      ctrl.target.set(0, 0, 0);
      ctrl.update();
    }
  }, [camera, inspectResetTick, isInspectMode]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    frameState.inspectBlend = THREE.MathUtils.damp(
      frameState.inspectBlend,
      isInspectMode ? 1 : 0,
      7,
      dt,
    );

    const sample = sampledRef.current;
    sampleFiveStageScroll(frameState.scrollProgress, sample);

    frameState.autoXrayMix = sample.autoXrayMix;
    frameState.scanProgress = sample.scanProgress;

    syncStageAtmosphere(
      {
        fog: fogRef.current,
        reflector: reflectorRef.current,
        bounceLight: bounceLightRef.current,
        rearStreakLight: rearStreakLightRef.current,
        rimLightformer: rimLightformerRef.current,
        floorLightformer: floorLightformerRef.current,
        currentGlow: atmoColorsRef.current.currentGlow,
        targetGlow: atmoColorsRef.current.targetGlow,
        currentMid: atmoColorsRef.current.currentMid,
        targetMid: atmoColorsRef.current.targetMid,
      },
      frameState.scrollProgress,
      sample.finaleMix,
      dt,
    );

    const aspect = size.width / Math.max(size.height, 1);
    const persp = state.camera as THREE.PerspectiveCamera;
    const targetFov =
      aspect < 0.95
        ? Math.min(54, SHOWCASE_CONFIG.cameraFov / Math.max(aspect * 1.15, 0.62))
        : SHOWCASE_CONFIG.cameraFov;

    if (Math.abs(persp.fov - targetFov) > 0.05) {
      persp.fov = targetFov;
      persp.updateProjectionMatrix();
    }

    if (isInspectMode) {
      if (controlsRef.current) {
        controlsRef.current.update();
      }
      return;
    }

    if (sample.finaleMix > 0.5 && !frameState.isDragging) {
      turntableAngleRef.current += dt * 0.38 * sample.finaleMix;
    } else if (sample.finaleMix < 0.05) {
      turntableAngleRef.current = 0;
    }

    activeShoeYawRef.current = sample.shoeYaw + turntableAngleRef.current;
    activeShoePitchRef.current = sample.shoePitch;

    if (aspect < 0.95) {
      sample.camTarget.x = 0;
      const inAct2Zones =
        smoothRange(frameState.scrollProgress, 0.14, 0.24) *
        (1 - smoothRange(frameState.scrollProgress, 0.83, 0.91));
      sample.camTarget.y -= inAct2Zones * 0.28;
    }

    const camLerp = 1 - Math.exp(-7.5 * dt);
    state.camera.position.lerp(sample.camPos, camLerp);
    currentLookAtRef.current.lerp(sample.camTarget, camLerp);
    state.camera.lookAt(currentLookAtRef.current);
  });

  return (
    <>
      <fog
        ref={fogRef}
        attach="fog"
        args={[SHOWCASE_CONFIG.backdropVoid, 6.5, 14]}
      />

      <ambientLight intensity={0.28} />
      <directionalLight
        position={[3.4, 5.4, 3.8]}
        intensity={1.7}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-3.5}
        shadow-bias={-0.0004}
      />
      <directionalLight
        position={[-3.6, 2.4, -3.2]}
        intensity={0.92}
        color="#d8e4f5"
      />
      {/* Soft low-intensity floor bounce light smoothly lerping to active SKU color */}
      <pointLight
        ref={bounceLightRef}
        position={[0, -0.2, 0.35]}
        intensity={0.85}
        distance={4.5}
        decay={2}
        color={SNEAKERS[0].stageGlow}
      />
      {/* Rear vertical streak light casting colorway reflection across satin floor */}
      <pointLight
        ref={rearStreakLightRef}
        position={[0, 0.65, -2.0]}
        intensity={2.1}
        distance={7.5}
        decay={2}
        color={SNEAKERS[0].stageGlow}
      />

      {/* Procedural zero-network studio softbox reflections with color-reactive rear rim */}
      <Environment resolution={256} frames={Infinity}>
        <color attach="background" args={["#0b0d12"]} />
        <Lightformer
          form="rect"
          intensity={2.8}
          color="#ffffff"
          position={[0, 5.5, 0.5]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[6.5, 3.0, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#d8e6ff"
          position={[-5.2, 1.8, 1.2]}
          rotation={[0, Math.PI / 2.3, 0]}
          scale={[4.5, 1.8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#fff4eb"
          position={[5.0, 2.0, 2.0]}
          rotation={[0, -Math.PI / 2.4, 0]}
          scale={[4.0, 2.2, 1]}
        />
        <Lightformer
          ref={rimLightformerRef}
          form="rect"
          intensity={2.1}
          color={SNEAKERS[0].stageGlow}
          position={[0, 1.35, -4.6]}
          scale={[2.2, 4.6, 1]}
        />
        <Lightformer
          ref={floorLightformerRef}
          form="rect"
          intensity={0.95}
          color={SNEAKERS[0].stageMid}
          position={[0, -3.2, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[7, 7, 1]}
        />
      </Environment>

      <group name="exosole-orbital-stage">
        {SNEAKERS.map((sneaker, index) => (
          <Suspense key={sneaker.id} fallback={null}>
            <SneakerModel
              sneaker={sneaker}
              index={index}
              activeIndex={activeIndex}
              activeShoeYawRef={activeShoeYawRef}
              activeShoePitchRef={activeShoePitchRef}
              wasDragRef={wasDragRef}
            />
          </Suspense>
        ))}
      </group>

      {/* Dark Satin Reflective Studio Floor at y = -0.46 */}
      <mesh
        position={[0, SHOWCASE_CONFIG.floorY, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <circleGeometry args={[12, 64]} />
        <MeshReflectorMaterial
          ref={reflectorRef}
          resolution={512}
          blur={[360, 120]}
          mixBlur={0.9}
          mixStrength={1.35}
          roughness={0.82}
          metalness={0.55}
          color="#08090C"
          mirror={0.35}
          transparent
          depthWrite={false}
          alphaMap={floorAlphaMap}
        />
      </mesh>

      <ContactShadows
        position={[0, SHOWCASE_CONFIG.floorY + 0.004, 0]}
        opacity={0.42}
        scale={8.2}
        blur={2.2}
        far={2.4}
        resolution={512}
        color="#030406"
      />

      <OrbitControls
        ref={controlsRef}
        enabled={isInspectMode}
        enablePan={false}
        enableZoom={true}
        minDistance={2.6}
        maxDistance={6.2}
        minPolarAngle={0}
        maxPolarAngle={Math.PI}
        enableDamping
        dampingFactor={0.06}
      />
    </>
  );
}

export default function SneakerStage({
  wasDragRef,
}: {
  wasDragRef: React.MutableRefObject<boolean>;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      camera={{
        fov: SHOWCASE_CONFIG.cameraFov,
        near: 0.1,
        far: 50,
        position: [...STAGE_WAYPOINTS[0].pos],
      }}
      className="h-full w-full"
    >
      <StageRig wasDragRef={wasDragRef} />
    </Canvas>
  );
}

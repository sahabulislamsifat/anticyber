"use client";

import { type ComponentRef, Suspense, useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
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

function smoothRange(x: number, edge0: number, edge1: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function sampleFiveStageScroll(progress: number, out: StageSample): void {
  // 5-Stage 500vh Choreography:
  // 0.00-0.14 Hold Stage 0 (Act 1 Carousel) -> 0.14-0.23 Ease to Stage 1
  // 0.23-0.38 Hold Stage 1 (Zone 01: 25% lands center) -> 0.38-0.47 Ease to Stage 2
  // 0.47-0.61 Hold Stage 2 (Zone 02: 50% lands center) -> 0.61-0.70 Ease to Stage 3
  // 0.70-0.83 Hold Stage 3 (Zone 03: 75% lands center) -> 0.83-0.91 Ease to Stage 4
  // 0.91-1.00 Hold Stage 4 Finale (100% crisp Studio PBR + turntable)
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
  out.camTarget.copy(out.camTarget).lerp(TGT_S2, w2);
  yaw = THREE.MathUtils.lerp(yaw, STAGE_WAYPOINTS[2].shoeYaw, w2);
  pitch = THREE.MathUtils.lerp(pitch, STAGE_WAYPOINTS[2].shoePitch, w2);

  out.camPos.lerp(POS_S3, w3);
  out.camTarget.copy(out.camTarget).lerp(TGT_S3, w3);
  yaw = THREE.MathUtils.lerp(yaw, STAGE_WAYPOINTS[3].shoeYaw, w3);
  pitch = THREE.MathUtils.lerp(pitch, STAGE_WAYPOINTS[3].shoePitch, w3);

  out.camPos.lerp(POS_S4, w4);
  out.camTarget.copy(out.camTarget).lerp(TGT_S4, w4);
  yaw = THREE.MathUtils.lerp(yaw, STAGE_WAYPOINTS[4].shoeYaw, w4);
  pitch = THREE.MathUtils.lerp(pitch, STAGE_WAYPOINTS[4].shoePitch, w4);

  out.shoeYaw = yaw;
  out.shoePitch = pitch;
  out.finaleMix = w4;

  // Smooth X-Ray scanline pass in Stage 3 (64% -> 86%), resolving back to Studio PBR in Stage 4.
  const xrayIn = smoothRange(progress, 0.63, 0.70);
  const xrayOut = 1 - smoothRange(progress, 0.83, 0.90);
  out.autoXrayMix = xrayIn * xrayOut;
  out.scanProgress = THREE.MathUtils.clamp((progress - 0.64) / 0.14, 0, 1);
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

  // Sync OrbitControls target & safe center framing when entering or resetting 360° Inspect.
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

    // Responsive portrait framing on narrow screens (<768px / aspect < 1.0):
    // Keep desktop 1440x900 locked at FOV 34; widen portrait FOV cleanly and center sneaker in upper 55%.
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

  const activeSku = SNEAKERS[activeIndex];

  return (
    <>
      <ambientLight intensity={0.32} />
      <directionalLight
        position={[3.4, 5.4, 3.8]}
        intensity={1.75}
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
        intensity={0.95}
        color="#d8e4f5"
      />
      <pointLight
        position={[0, 1.4, -2.8]}
        intensity={1.15}
        distance={8}
        color={activeSku.glowHex}
      />

      {/* Procedural zero-network studio softbox reflections */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#14161a"]} />
        <Lightformer
          form="rect"
          intensity={3.0}
          color="#ffffff"
          position={[0, 5.5, 0.5]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[6.5, 3.0, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#d8e6ff"
          position={[-5.2, 1.8, 1.2]}
          rotation={[0, Math.PI / 2.3, 0]}
          scale={[4.5, 1.8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#fff4eb"
          position={[5.0, 2.0, 2.0]}
          rotation={[0, -Math.PI / 2.4, 0]}
          scale={[4.0, 2.2, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.6}
          color="#b8c4d4"
          position={[0, 1.2, -5.0]}
          scale={[4.2, 4.2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.65}
          color="#6c7480"
          position={[0, -3.5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[8, 8, 1]}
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

      <ContactShadows
        position={[0, SHOWCASE_CONFIG.outsoleGroundY - 0.004, 0]}
        opacity={0.5}
        scale={8.2}
        blur={2.2}
        far={2.4}
        resolution={512}
        color="#050608"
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

export type RenderMode = "studio" | "clay" | "xray";

export type ZoneId = 0 | 1 | 2 | 3 | 4;

export interface SpecRow {
  readonly label: string;
  readonly value: string;
}

export interface ZoneBreakdown {
  readonly zone: 1 | 2 | 3;
  readonly callout: string;
  readonly title: string;
  readonly summary: string;
  readonly align: "left" | "right";
  readonly specs: readonly SpecRow[];
  readonly barLabel: string;
  readonly barPercent: number;
}

export interface SneakerSKU {
  readonly id: string;
  readonly sku: string;
  readonly shortCode: string;
  readonly name: string;
  readonly modelPath: string;
  readonly accentHex: string;
  readonly glowHex: string;
  readonly stageGlow: string;
  readonly stageMid: string;
  readonly coreLabel: string;
  readonly polymerTag: string;
  readonly zones: readonly [ZoneBreakdown, ZoneBreakdown, ZoneBreakdown];
}

export interface StageWaypoint {
  readonly pos: readonly [number, number, number];
  readonly target: readonly [number, number, number];
  readonly shoeYaw: number;
  readonly shoePitch: number;
}

export const DRACO_DECODER_PATH = "/draco/";

export const SHOWCASE_CONFIG = {
  normalizedMaxDimension: 2.0,
  outsoleGroundY: -0.35,
  floorY: -0.46,
  cameraFov: 34,
  stage1Start: 0.18,
  stage2Start: 0.40,
  stage3Start: 0.64,
  stage4Start: 0.86,
  backdropVoid: "#06070A",
  backdropObsidian: "#06070A",
  backdropMid: "#1B1E24",
  backdropSlate: "#32383E",
} as const;

export const STAGE_WAYPOINTS: Record<ZoneId, StageWaypoint> = {
  0: {
    pos: [0.0, 0.25, 4.65],
    target: [0.0, -0.02, 0.0],
    shoeYaw: 0.28,
    shoePitch: 0.0,
  },
  1: {
    pos: [0.55, 1.35, 3.65],
    target: [-0.38, -0.02, 0.0],
    shoeYaw: -0.42,
    shoePitch: 0.12,
  },
  2: {
    pos: [-1.45, 0.35, 3.45],
    target: [0.42, -0.06, 0.0],
    shoeYaw: 0.58,
    shoePitch: 0.04,
  },
  3: {
    pos: [1.25, 0.32, 3.65],
    target: [-0.42, -0.04, 0.0],
    shoeYaw: 2.45,
    shoePitch: 0.0,
  },
  4: {
    pos: [0.0, 0.35, 4.35],
    target: [0.0, -0.02, 0.0],
    shoeYaw: 0.28,
    shoePitch: 0.0,
  },
};

export const SNEAKERS: readonly SneakerSKU[] = [
  {
    id: "ex-01",
    sku: "EX-01",
    shortCode: "01",
    name: "SOLAR STRIDE",
    modelPath: "/models/ex-01-solar-stride.glb",
    accentHex: "#FF5A00",
    glowHex: "#FF5A00",
    stageGlow: "#FF5500",
    stageMid: "#5C1900",
    coreLabel: "Amber",
    polymerTag: "AMBER-50 CORE",
    zones: [
      {
        zone: 1,
        callout: "EX-01-V // VAMP & COLLAR",
        title: "Parametric Dorsal Cage",
        summary:
          "Sculpted collar cavity integrated with a six-ribbed compression vamp bridge.",
        align: "left",
        barLabel: "CAGE DENSITY",
        barPercent: 88,
        specs: [
          { label: "STRUCTURE", value: "Monoblock Parametric Cage" },
          { label: "LACING", value: "6-Ribbed Compression Bridge" },
          { label: "COLLAR", value: "Anatomical High-Tab" },
        ],
      },
      {
        zone: 2,
        callout: "EX-01-C // POLYMER CORE",
        title: "Amber Elastomer Shell",
        summary:
          "Translucent Solar Amber inner core ventilated by dual forefoot intake tunnels.",
        align: "right",
        barLabel: "CORE GLOSS",
        barPercent: 94,
        specs: [
          { label: "CORE", value: "High-Gloss Elastomer Shell" },
          { label: "VENTS", value: "Dual Forefoot Tunnel Intakes" },
          { label: "FINISH", value: "Specular Clearcoat 0.12" },
        ],
      },
      {
        zone: 3,
        callout: "EX-01-P // EXOSOLE CHASSIS",
        title: "Hollow Suspension Chassis",
        summary:
          "Open circular heel compression tunnels paired with a swept rear pull-tab.",
        align: "left",
        barLabel: "X-RAY SCAN",
        barPercent: 100,
        specs: [
          { label: "CHASSIS", value: "Dual-Tunnel Hollow Pods" },
          { label: "DROP", value: "8.5mm Kinetic Cantilever" },
          { label: "MASS", value: "248g (US 9)" },
        ],
      },
    ],
  },
  {
    id: "ex-02",
    sku: "EX-02",
    shortCode: "02",
    name: "AMETHYST EXOSOLE",
    modelPath: "/models/ex-02-amethyst-exosole.glb",
    accentHex: "#8B2FC9",
    glowHex: "#A855F7",
    stageGlow: "#7E22CE",
    stageMid: "#2E0B52",
    coreLabel: "Amethyst",
    polymerTag: "AMETHYST-50 CORE",
    zones: [
      {
        zone: 1,
        callout: "EX-02-V // VAMP & COLLAR",
        title: "Parametric Dorsal Cage",
        summary:
          "High-containment collar geometry locked into a sculpted tongue shield.",
        align: "left",
        barLabel: "CAGE DENSITY",
        barPercent: 88,
        specs: [
          { label: "STRUCTURE", value: "Monoblock Parametric Cage" },
          { label: "LACING", value: "6-Ribbed Compression Bridge" },
          { label: "COLLAR", value: "Anatomical High-Tab" },
        ],
      },
      {
        zone: 2,
        callout: "EX-02-C // POLYMER CORE",
        title: "Amethyst Elastomer Shell",
        summary:
          "Deep translucent Amethyst inner core framed by twin forefoot ports.",
        align: "right",
        barLabel: "CORE GLOSS",
        barPercent: 94,
        specs: [
          { label: "CORE", value: "High-Gloss Elastomer Shell" },
          { label: "VENTS", value: "Dual Forefoot Tunnel Intakes" },
          { label: "FINISH", value: "Specular Clearcoat 0.12" },
        ],
      },
      {
        zone: 3,
        callout: "EX-02-P // EXOSOLE CHASSIS",
        title: "Hollow Suspension Chassis",
        summary:
          "Twin circular rear-lateral suspension tunnels tuned for torsional lock.",
        align: "left",
        barLabel: "X-RAY SCAN",
        barPercent: 100,
        specs: [
          { label: "CHASSIS", value: "Dual-Tunnel Hollow Pods" },
          { label: "DROP", value: "8.5mm Kinetic Cantilever" },
          { label: "MASS", value: "248g (US 9)" },
        ],
      },
    ],
  },
  {
    id: "ex-03",
    sku: "EX-03",
    shortCode: "03",
    name: "LUMINOUS VELOCITY",
    modelPath: "/models/ex-03-luminous-velocity.glb",
    accentHex: "#0066FF",
    glowHex: "#3B82F6",
    stageGlow: "#0055FF",
    stageMid: "#001C5C",
    coreLabel: "Cobalt",
    polymerTag: "COBALT-50 CORE",
    zones: [
      {
        zone: 1,
        callout: "EX-03-V // VAMP & COLLAR",
        title: "Parametric Dorsal Cage",
        summary:
          "Continuous exoskeleton upper bridging heel collar and ribbed dorsal saddle.",
        align: "left",
        barLabel: "CAGE DENSITY",
        barPercent: 88,
        specs: [
          { label: "STRUCTURE", value: "Monoblock Parametric Cage" },
          { label: "LACING", value: "6-Ribbed Compression Bridge" },
          { label: "COLLAR", value: "Anatomical High-Tab" },
        ],
      },
      {
        zone: 2,
        callout: "EX-03-C // POLYMER CORE",
        title: "Cobalt Elastomer Shell",
        summary:
          "Gloss-sealed Cobalt inner elastomer vessel with forward intake apertures.",
        align: "right",
        barLabel: "CORE GLOSS",
        barPercent: 94,
        specs: [
          { label: "CORE", value: "High-Gloss Elastomer Shell" },
          { label: "VENTS", value: "Dual Forefoot Tunnel Intakes" },
          { label: "FINISH", value: "Specular Clearcoat 0.12" },
        ],
      },
      {
        zone: 3,
        callout: "EX-03-P // EXOSOLE CHASSIS",
        title: "Hollow Suspension Chassis",
        summary:
          "Cantilevered heel spine with open hollow midsole energy-return pods.",
        align: "left",
        barLabel: "X-RAY SCAN",
        barPercent: 100,
        specs: [
          { label: "CHASSIS", value: "Dual-Tunnel Hollow Pods" },
          { label: "DROP", value: "8.5mm Kinetic Cantilever" },
          { label: "MASS", value: "248g (US 9)" },
        ],
      },
    ],
  },
  {
    id: "ex-04",
    sku: "EX-04",
    shortCode: "04",
    name: "EMERALD EXOSOLE",
    modelPath: "/models/ex-04-emerald-exosole.glb",
    accentHex: "#00A859",
    glowHex: "#10B981",
    stageGlow: "#00A859",
    stageMid: "#003B1F",
    coreLabel: "Emerald",
    polymerTag: "EMERALD-50 CORE",
    zones: [
      {
        zone: 1,
        callout: "EX-04-V // VAMP & COLLAR",
        title: "Parametric Dorsal Cage",
        summary:
          "Tensioned monoblock cage cradling the collar and six-ribbed lacing channel.",
        align: "left",
        barLabel: "CAGE DENSITY",
        barPercent: 88,
        specs: [
          { label: "STRUCTURE", value: "Monoblock Parametric Cage" },
          { label: "LACING", value: "6-Ribbed Compression Bridge" },
          { label: "COLLAR", value: "Anatomical High-Tab" },
        ],
      },
      {
        zone: 2,
        callout: "EX-04-C // POLYMER CORE",
        title: "Emerald Elastomer Shell",
        summary:
          "Translucent Emerald elastomer sleeve paired with dual forefoot cooling ports.",
        align: "right",
        barLabel: "CORE GLOSS",
        barPercent: 94,
        specs: [
          { label: "CORE", value: "High-Gloss Elastomer Shell" },
          { label: "VENTS", value: "Dual Forefoot Tunnel Intakes" },
          { label: "FINISH", value: "Specular Clearcoat 0.12" },
        ],
      },
      {
        zone: 3,
        callout: "EX-04-P // EXOSOLE CHASSIS",
        title: "Hollow Suspension Chassis",
        summary:
          "Swept heel pull-tab and open circular pods isolating impact attenuation.",
        align: "left",
        barLabel: "X-RAY SCAN",
        barPercent: 100,
        specs: [
          { label: "CHASSIS", value: "Dual-Tunnel Hollow Pods" },
          { label: "DROP", value: "8.5mm Kinetic Cantilever" },
          { label: "MASS", value: "248g (US 9)" },
        ],
      },
    ],
  },
] as const;

export function getZoneFromProgress(progress: number): ZoneId {
  if (progress < SHOWCASE_CONFIG.stage1Start) return 0;
  if (progress < SHOWCASE_CONFIG.stage2Start) return 1;
  if (progress < SHOWCASE_CONFIG.stage3Start) return 2;
  if (progress < SHOWCASE_CONFIG.stage4Start) return 3;
  return 4;
}

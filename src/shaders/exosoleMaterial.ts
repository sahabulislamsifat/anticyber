import * as THREE from "three";

export interface ExosoleShaderUniforms {
  uClayMix: { value: number };
  uXrayMix: { value: number };
  uScanProgress: { value: number };
  uTime: { value: number };
  uAccentColor: { value: THREE.Color };
}

export function createExosoleUniforms(accentHex: string): ExosoleShaderUniforms {
  return {
    uClayMix: { value: 0 },
    uXrayMix: { value: 0 },
    uScanProgress: { value: 0 },
    uTime: { value: 0 },
    uAccentColor: { value: new THREE.Color(accentHex) },
  };
}

/**
 * Upgrades a standard GLTF material into a clearcoat-enhanced physical material
 * with custom GLSL hooks that smoothly interpolate between STUDIO PBR,
 * CLAY SCULPT, and X-RAY SCAN modes without breaking baked WebP PBR maps.
 */
export function createExosoleSurfaceMaterial(
  source: THREE.Material,
  uniforms: ExosoleShaderUniforms,
  cacheKeySuffix: string,
): THREE.MeshPhysicalMaterial {
  const std = source as THREE.MeshStandardMaterial;

  const mat = new THREE.MeshPhysicalMaterial({
    name: std.name || `exosole-surface-${cacheKeySuffix}`,
    color: std.color ? std.color.clone() : new THREE.Color(0xffffff),
    map: std.map ?? null,
    normalMap: std.normalMap ?? null,
    normalScale: std.normalScale ? std.normalScale.clone() : new THREE.Vector2(1, 1),
    roughnessMap: std.roughnessMap ?? null,
    metalnessMap: std.metalnessMap ?? null,
    aoMap: std.aoMap ?? null,
    aoMapIntensity: std.aoMapIntensity ?? 1,
    emissive: std.emissive ? std.emissive.clone() : new THREE.Color(0x000000),
    emissiveMap: std.emissiveMap ?? null,
    emissiveIntensity: std.emissiveIntensity ?? 1,
    roughness: typeof std.roughness === "number" ? std.roughness : 1,
    metalness: typeof std.metalness === "number" ? std.metalness : 1,
    clearcoat: 0.12,
    clearcoatRoughness: 0.24,
    envMapIntensity: 1.15,
    side: THREE.DoubleSide,
  });

  mat.customProgramCacheKey = () => `exosole-surface-v1-${cacheKeySuffix}`;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uClayMix = uniforms.uClayMix;
    shader.uniforms.uXrayMix = uniforms.uXrayMix;
    shader.uniforms.uScanProgress = uniforms.uScanProgress;
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uAccentColor = uniforms.uAccentColor;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vExosoleLocalPos;
varying vec3 vExosoleWorldPos;`,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
vExosoleLocalPos = transformed;
vExosoleWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uClayMix;
uniform float uXrayMix;
uniform float uScanProgress;
uniform float uTime;
uniform vec3 uAccentColor;
varying vec3 vExosoleLocalPos;
varying vec3 vExosoleWorldPos;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec3 exosoleClayAlbedo = vec3(0.565, 0.592, 0.632);
diffuseColor.rgb = mix(diffuseColor.rgb, exosoleClayAlbedo, uClayMix);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.016, 0.024), uXrayMix);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.75, uClayMix);
roughnessFactor = mix(roughnessFactor, 0.34, uXrayMix);`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor, 0.04, uClayMix);
metalnessFactor = mix(metalnessFactor, 0.16, uXrayMix);`,
      )
      .replace(
        "#include <lights_physical_fragment>",
        `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
  material.clearcoat *= clamp(1.0 - uClayMix - uXrayMix, 0.0, 1.0);
#endif`,
      )
      .replace(
        "#include <opaque_fragment>",
        `float exosoleFresnel = pow(
  1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0),
  2.4
);
float studioMask = clamp(1.0 - uClayMix - uXrayMix, 0.0, 1.0);
outgoingLight += vec3(0.75, 0.82, 0.92) * (exosoleFresnel * 0.075 * studioMask);

if (uXrayMix > 0.001) {
  float scanPhase = fract(uScanProgress * 0.85 + uTime * 0.22);
  float scanPlaneY = mix(-0.42, 0.92, scanPhase);
  float distToScan = abs(vExosoleWorldPos.y - scanPlaneY);
  float scanPulse = exp(-distToScan * 22.0) * 1.35 + smoothstep(0.032, 0.0, distToScan) * 1.15;
  float horizontalRibs = smoothstep(0.90, 1.0, 0.5 + 0.5 * sin(vExosoleWorldPos.y * 145.0 - uTime * 3.0));
  vec3 xraySilhouette = outgoingLight * 0.12 + vec3(0.008, 0.012, 0.022);
  vec3 xrayRim = uAccentColor * (exosoleFresnel * 1.85 + pow(exosoleFresnel, 4.5) * 1.25);
  vec3 xrayScan = uAccentColor * (scanPulse + horizontalRibs * (0.28 + exosoleFresnel * 0.65));
  outgoingLight = mix(outgoingLight, xraySilhouette + xrayRim + xrayScan, uXrayMix);
}

#include <opaque_fragment>`,
      );
  };

  return mat;
}

/**
 * Paired wireframe overlay shader synchronized to the X-Ray scanline pass.
 * Rendered additively only when uXrayMix > 0.01.
 */
export function createXrayWireframeMaterial(
  uniforms: ExosoleShaderUniforms,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uXrayMix: uniforms.uXrayMix,
      uScanProgress: uniforms.uScanProgress,
      uTime: uniforms.uTime,
      uAccentColor: uniforms.uAccentColor,
    },
    wireframe: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vViewNormal;
      varying vec3 vViewPos;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
        vViewNormal = normalize(normalMatrix * normal);
        vViewPos = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uXrayMix;
      uniform float uScanProgress;
      uniform float uTime;
      uniform vec3 uAccentColor;
      varying vec3 vWorldPos;
      varying vec3 vViewNormal;
      varying vec3 vViewPos;

      void main() {
        if (uXrayMix < 0.01) discard;
        float fresnel = pow(1.0 - clamp(abs(dot(normalize(vViewNormal), normalize(vViewPos))), 0.0, 1.0), 1.6);
        float scanPhase = fract(uScanProgress * 0.85 + uTime * 0.22);
        float scanPlaneY = mix(-0.42, 0.92, scanPhase);
        float distToScan = abs(vWorldPos.y - scanPlaneY);
        float scanBand = exp(-distToScan * 14.0) * 1.15;
        float alpha = clamp((0.12 + fresnel * 0.55 + scanBand * 0.75) * uXrayMix, 0.0, 0.95);
        vec3 color = mix(uAccentColor, vec3(1.0), scanBand * 0.35);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}

import { Color, MeshPhysicalMaterial } from 'three';

import type { Glaze } from './glazes';

/** The most rings a pot has: one for each point a project can hold. */
export const MOST_RINGS = 8;

type Coat = {
  glaze: Glaze;
  /** Raw and wet on the wheel, and pale once it is dry. */
  clay: string;
  fired: string;
  /** Any number. Two pots with different seeds have run differently in the fire. */
  seed: number;
  rings?: readonly number[];
};

const toUniforms = ({ glaze, clay, fired, seed, rings = [] }: Coat) => ({
  uCoat: { value: new Color(glaze.coat) },
  uPool: { value: new Color(glaze.pool) },
  uThin: { value: new Color(glaze.thin) },
  uClay: { value: new Color(clay) },
  uFired: { value: new Color(fired) },
  uSpecks: { value: glaze.specks },
  uSeed: { value: seed },
  /** Everything above this share of the height is glazed. Over 1, nothing is. */
  uLine: { value: 0.13 },
  /** How far the glaze has run down from that line, 0 to 1. */
  uRun: { value: 1 },
  uWet: { value: 0 },
  /** Glaze that has not been in the fire yet is a pale, dull powder. */
  uRaw: { value: 0 },
  /** 0 is cold, 1 is as hot as a kiln gets. */
  uHeat: { value: 0 },
  uRings: { value: Array.from({ length: MOST_RINGS }, (_, index) => rings[index] ?? -9) },
  /** How far each ring has turned to gold. */
  uGold: { value: Array.from({ length: MOST_RINGS }, () => 0) },
});

/** Clay and glaze in one material: which of the two is seen depends on the height it was dipped to. */
export class GlazeMaterial extends MeshPhysicalMaterial {
  readonly uniforms: ReturnType<typeof toUniforms>;

  constructor(coat: Coat) {
    super({ roughness: 1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 });
    this.uniforms = toUniforms(coat);
  }

  override onBeforeCompile(shader: Parameters<MeshPhysicalMaterial['onBeforeCompile']>[0]): void {
    Object.assign(shader.uniforms, this.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec4 pot;\nvarying vec4 vPot;\nvarying vec3 vAt;`,
      )
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvPot = pot;\nvAt = position;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${COLOUR}`)
      .replace('#include <roughnessmap_fragment>', ROUGHNESS)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gold;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${NORMAL}`)
      .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal = normal;')
      .replace('#include <emissivemap_fragment>', EMISSIVE)
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>\nmaterial.clearcoat = max(glazed * (1.0 - gold) * (1.0 - uRaw), uWet * 0.55) * (1.0 - uHeat);\nmaterial.clearcoatRoughness = mix(0.26, 0.05, glazed);`,
      );
  }

  override customProgramCacheKey(): string {
    return 'folix-kiln-glaze';
  }
}

const HEAD = /* glsl */ `
varying vec4 vPot;
varying vec3 vAt;
uniform vec3 uCoat, uPool, uThin, uClay, uFired;
uniform float uSpecks, uSeed, uLine, uRun, uWet, uRaw, uHeat;
uniform float uRings[${MOST_RINGS}];
uniform float uGold[${MOST_RINGS}];

vec3 hash3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453);
}
float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(dot(hash3(i), f), dot(hash3(i + vec3(1, 0, 0)), f - vec3(1, 0, 0)), u.x),
        mix(dot(hash3(i + vec3(0, 1, 0)), f - vec3(0, 1, 0)), dot(hash3(i + vec3(1, 1, 0)), f - vec3(1, 1, 0)), u.x), u.y),
    mix(mix(dot(hash3(i + vec3(0, 0, 1)), f - vec3(0, 0, 1)), dot(hash3(i + vec3(1, 0, 1)), f - vec3(1, 0, 1)), u.x),
        mix(dot(hash3(i + vec3(0, 1, 1)), f - vec3(0, 1, 1)), dot(hash3(i + vec3(1, 1, 1)), f - vec3(1, 1, 1)), u.x), u.y),
    u.z);
}
/* Iron spots: a few small round ones, never in rows. */
float specks(vec3 p, float size) {
  vec3 i = floor(p);
  float found = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 cell = i + vec3(x, y, z);
    vec3 r = hash3(cell) * 0.5 + 0.5;
    float big = size * (0.35 + 0.65 * fract(r.x * 17.0)) * step(0.72, fract(r.y * 31.0));
    found = max(found, 1.0 - smoothstep(big * 0.55, big, length(cell + r - p)));
  }
  return found;
}
/* Clear of the red there is orange, and past that nearly white, as steel or clay glows. */
vec3 glow(float t) {
  return vec3(1.0, 0.09, 0.008) * smoothstep(0.06, 0.62, t) * 0.62
    + vec3(1.0, 0.36, 0.03) * smoothstep(0.38, 0.85, t) * 0.62
    + vec3(0.6, 0.42, 0.1) * smoothstep(0.7, 1.0, t) * 0.85;
}
vec3 bend(vec3 surface, vec3 normal, float high, float side) {
  vec3 dx = dFdx(surface), dy = dFdy(surface);
  vec3 r1 = cross(dy, normal), r2 = cross(normal, dx);
  float det = dot(dx, r1) * side;
  vec3 lean = sign(det) * (dFdx(high) * r1 + dFdy(high) * r2);
  return normalize(abs(det) * normal - lean);
}
`;

const COLOUR = /* glsl */ `
float around = atan(vAt.z, vAt.x);
vec3 onRing = vec3(cos(around), sin(around), uSeed);
float inside = step(0.5, vPot.y);
/* The glaze stopped at a wavy line, and ran on from there in a few places. */
float wavy = noise3(onRing * vec3(1.3, 1.3, 1.0)) * 0.05 + noise3(onRing * vec3(4.0, 4.0, 1.0) + 7.0) * 0.018;
float runs = pow(max(0.0, noise3(onRing * vec3(3.4, 3.4, 1.0) + 3.0) * 1.9), 2.2) * 0.2
  + pow(max(0.0, noise3(onRing * vec3(8.0, 8.0, 1.0) + 11.0) * 1.8), 3.0) * 0.09;
float above = vPot.x - (uLine + wavy - runs * uRun);
above = mix(above, uLine > 1.0 ? -1.0 : 1.0, inside);
float fine = fwidth(above) + 0.0008;
float glazed = smoothstep(-fine, fine, above);
/* Thick in a bead along its edge and in every corner, thin where the wall bends outwards. */
float bead = exp(-max(above, 0.0) / 0.016) * (1.0 - inside);
float cloud = noise3(vAt * vec3(2.6, 1.7, 2.6) + uSeed) * 0.5 + noise3(vAt * vec3(13.0, 2.6, 13.0) + uSeed) * 0.34 + noise3(vAt * vec3(38.0, 6.0, 38.0)) * 0.16;
float thick = clamp(0.36 + cloud * 0.5 + bead * 0.6 - vPot.w * 0.62 - vPot.z * 0.12 + (0.45 - min(vPot.x, 0.75)) * 0.3 + inside * 0.25, 0.0, 1.0);

float ringGold = 0.0;
for (int i = 0; i < ${MOST_RINGS}; i++) ringGold = max(ringGold, uGold[i] * step(abs(vPot.x - uRings[i]), 0.0135));
float gold = ringGold * smoothstep(0.12, 0.42, vPot.z) * (1.0 - inside);

float grain = noise3(vAt * 46.0) * 0.5 + noise3(vAt * 120.0) * 0.5;
vec3 raw = mix(uFired, uClay, uWet) * (1.0 + grain * 0.16 + noise3(vAt * 3.0 + uSeed) * 0.14);
/* A blush of iron where the fire licked the bare clay next to the glaze. */
raw = mix(raw, raw * vec3(0.86, 0.6, 0.45), exp(-abs(above) / 0.03) * 0.7 * step(uLine, 1.0) * (1.0 - uWet));
vec3 coat = mix(uThin, uCoat, smoothstep(0.02, 0.34, thick));
coat = mix(coat, uPool, smoothstep(0.46, 1.0, thick));
float spots = max(specks(vAt * 15.0 + uSeed, 0.3), specks(vAt * 34.0 + uSeed, 0.4) * 0.8);
coat = mix(coat, vec3(0.13, 0.065, 0.035), spots * uSpecks * 0.85);
coat = mix(coat, mix(uCoat, vec3(0.8, 0.78, 0.74), 0.52) * (0.94 + cloud * 0.12), uRaw);
diffuseColor.rgb = mix(raw, coat, glazed);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.62, 0.22), gold);
diffuseColor.rgb *= 1.0 - smoothstep(0.0, 0.5, uHeat) * 0.8;
`;

const ROUGHNESS = /* glsl */ `
float roughnessFactor = mix(mix(0.92, 0.42 + grain * 0.1, uWet), mix(0.34, 0.88, uRaw), glazed);
roughnessFactor = mix(roughnessFactor, 0.2 + grain * 0.12, gold);
`;

/* The marks of the fingers wind up the wall in one long line. Under the glaze they are nearly gone. */
const NORMAL = /* glsl */ `
float marks = sin(vAt.y * 62.0 + around + noise3(vAt * vec3(1.6, 5.0, 1.6)) * 4.0) * (0.0012 + noise3(vAt * vec3(1.0, 4.0, 1.0) + 5.0) * 0.0016) * (1.0 - vPot.z);
float skin = marks * mix(1.0, 0.3, glazed) + grain * 0.0011 * (1.0 - glazed) * (1.0 - uWet * 0.7);
skin += glazed * (0.007 * smoothstep(0.0, 0.012, above + inside) + bead * 0.006) + cloud * 0.002 * glazed;
normal = bend(-vViewPosition, normal, skin, faceDirection);
`;

const EMISSIVE = /* glsl */ `
if (uHeat > 0.0) {
  float hot = uHeat * (0.93 + cloud * 0.16) - (1.0 - uHeat) * (vPot.x * 0.22 - inside * 0.2);
  float facing = clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
  totalEmissiveRadiance += glow(clamp(hot, 0.0, 1.0)) * (0.16 + 0.84 * facing) * (0.8 + glazed * 0.2 + inside * 0.4);
}
`;

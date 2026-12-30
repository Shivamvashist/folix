import { Color, DoubleSide, MeshPhysicalMaterial, Texture } from 'three';

import { createEtching, createScuffs, HALF_FACE } from './etching';
import type { House } from './palette';
import { CHIN, TOP } from './visage';

const NOISE = /* glsl */ `
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float rough3(vec3 p) { return noise(p) * 0.5 + noise(p * 2.1) * 0.3 + noise(p * 4.3) * 0.2; }
vec3 dent(vec3 surface, vec3 normal, float high, float side) {
  vec3 dx = dFdx(surface), dy = dFdy(surface);
  vec3 r1 = cross(dy, normal), r2 = cross(normal, dx);
  float det = dot(dx, r1) * side;
  if (abs(det) < 1e-12) return normal;
  return normalize(abs(det) * normal - sign(det) * (dFdx(high) * r1 + dFdy(high) * r2));
}
/* One thin line here and there, never a brushed sheet. */
float nick(vec2 p, float turn, float many) {
  p = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p * many;
  vec2 cell = floor(p * vec2(1.0, 9.0));
  float dice = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5);
  vec2 in_ = fract(p * vec2(1.0, 9.0));
  return step(0.93, dice) * smoothstep(0.5, 0.35, abs(in_.x - 0.5)) * smoothstep(0.22, 0.0, abs(in_.y - 0.5));
}
`;

/** Forged by hand and worn for years: bright where it is touched, black where nobody can reach. */
const SURFACE = /* glsl */ `
float scale = rough3(vAt * 4.2);
float grain = rough3(vAt * 26.0);
float hammer = noise(vAt * 9.0) * 0.65 + noise(vAt * 17.0) * 0.35;
float nicks = nick(vAt.xy + vAt.z, 0.6, 5.0) + nick(vAt.xy - vAt.z, -0.9, 7.0) * 0.7;
float hollow = clamp(vWear.x * (0.75 + 0.5 * grain), 0.0, 1.0);
float worn = clamp(vWear.y * (0.55 + 0.9 * grain), 0.0, 1.0);
diffuseColor.rgb *= 0.74 + scale * 0.36;
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.7, 0.58, 0.48), smoothstep(0.58, 0.8, rough3(vAt * 2.7 + 9.0)) * 0.4);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.12, 0.105, 0.1), hollow * 0.92);
diffuseColor.rgb = mix(diffuseColor.rgb, min(vec3(0.95), diffuseColor.rgb * 1.5 + 0.06), worn * 0.8);
float gold = GOLD * (0.8 + 0.2 * step(0.36, grain));
diffuseColor.rgb = mix(diffuseColor.rgb, uGilt * (0.8 + 0.4 * scale), gold);
`;

export type Iron = MeshPhysicalMaterial & { uniforms?: Record<string, { value: unknown }> };

/** What a piece of iron does besides being iron. */
type IronCut = {
  name?: string;
  /** What is laid into it, where its geometry says so. */
  gilt?: string;
  roughness?: number;
  /** Where it is laid in. The mask has none, and keeps something else in that place. */
  gold?: string;
  uniforms?: Record<string, { value: unknown }>;
  head?: string;
  /** Marks that are cut into it, after the dents of the hammer. */
  marks?: string;
  /** Before anything else is known about the colour. */
  tint?: string;
  glow?: string;
};

/**
 * Bare iron, or anything else that was forged: gilt is iron with another colour. Geometry may bring
 * `wear` with it (hollow, worn, gilded, how far the edge is). Without it, the iron is as good as new.
 */
export function createIron(color: string, extra: IronCut = {}): Iron {
  const material: Iron = new MeshPhysicalMaterial({
    color: new Color(color),
    metalness: 1,
    roughness: extra.roughness ?? 0.31,
    side: DoubleSide,
  });
  const uniforms = { uGilt: { value: new Color(extra.gilt ?? color) }, ...extra.uniforms };
  material.uniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec4 wear;\nvarying vec4 vWear;\nvarying vec3 vAt, vRight, vUp;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvAt = position;\nvWear = wear;\nvRight = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));\nvUp = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vAt, vRight, vUp;\nvarying vec4 vWear;\nuniform vec3 uGilt;\n${NOISE}\n${extra.head ?? ''}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n${SURFACE.replace('GOLD', extra.gold ?? 'vWear.z')}\n${extra.tint ?? ''}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor = roughness * (0.72 + scale * 0.5 + grain * 0.12) + hollow * 0.4 - worn * 0.1 + nicks * 0.12;
roughnessFactor = clamp(mix(roughnessFactor, 0.24, gold), 0.17, 1.0);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = dent(-vViewPosition, normal, hammer * 0.0042 + grain * 0.0003, faceDirection);\n' +
          (extra.marks ?? ''),
      )
      .replace('#include <emissivemap_fragment>', extra.glow ?? '')
      // One mirror of a pixel towards a lamp would light up the whole hall.
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight = min(outgoingLight, vec3(9.0));\n#include <opaque_fragment>',
      );
  };
  for (const { value } of Object.values(uniforms))
    if (value instanceof Texture) material.addEventListener('dispose', () => value.dispose());
  material.customProgramCacheKey = () => `folix-iron-${extra.name ?? 'plain'}`;
  return material;
}

/** Reads a picture of marks: `toMarks` says where in it a place on the iron is. */
const readMarks = (span: readonly [number, number], place: string) => /* glsl */ `
uniform sampler2D uEtch;
const vec2 SPAN = vec2(${span[0].toFixed(3)}, ${span[1].toFixed(3)});
vec2 toMarks() { return ${place} / SPAN; }
float readHigh(vec2 at) { vec2 mark = texture2D(uEtch, at).rg; return mark.g * 0.6 - mark.r; }
`;

/** Grime in every cut, rust around it, and bare metal on the lips of a scar. */
const GRIME = /* glsl */ `
vec3 etch = texture2D(uEtch, toMarks()).rgb;
float soil = clamp(etch.b * (0.5 + grain), 0.0, 1.0);
diffuseColor.rgb *= 0.9 - 0.22 * smoothstep(0.35, 0.75, rough3(vAt * vec3(3.1, 5.0, 3.1) + 4.0));
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.5, 0.36, 0.25), soil * smoothstep(0.35, 0.7, scale + soil * 0.3));
diffuseColor.rgb *= 1.0 - 0.45 * soil;
diffuseColor.rgb = mix(diffuseColor.rgb, min(vec3(0.95), diffuseColor.rgb * 1.6 + 0.1), etch.g * 0.55 * (1.0 - etch.r));
diffuseColor.rgb *= 1.0 - 0.9 * smoothstep(0.15, 0.85, etch.r);`;

const CUTS = /* glsl */ `
vec2 markAt = toMarks(), markStep = vec2(0.0011, 0.0008);
vec2 slope = vec2(readHigh(markAt + vec2(markStep.x, 0.0)) - readHigh(markAt - vec2(markStep.x, 0.0)),
  readHigh(markAt + vec2(0.0, markStep.y)) - readHigh(markAt - vec2(0.0, markStep.y))) / (2.0 * markStep * SPAN);
normal = normalize(normal - faceDirection * 0.0052 * (slope.x * vRight + slope.y * vUp));`;

/** The iron of the armour. It has been in the same wars as the mask. */
export function createArmourIron(color: string, gilt: string): Iron {
  return createIron(color, {
    name: 'armour',
    gilt,
    roughness: 0.4,
    uniforms: { uEtch: { value: createScuffs() } },
    head: readMarks([2.3, 2.3], 'vec2(vAt.x + vAt.z * 0.7, vAt.y)'),
    tint: GRIME,
    marks: CUTS,
  });
}

/**
 * The iron of the mask. The light behind it shows in its seams, by as much as `seam` says. `vWear.z` is
 * how far across the face a place is.
 */
export function createMaskIron(house: House, seam: { value: number }): Iron {
  const place = `vec2(vWear.z + ${HALF_FACE.toFixed(3)}, vAt.y - (${CHIN.toFixed(3)}))`;
  return createIron(house.iron, {
    name: 'mask',
    gold: '0.0',
    roughness: 0.45,
    uniforms: { uSeam: seam, uLight: { value: new Color(house.light) }, uEtch: { value: createEtching() } },
    head: `uniform float uSeam;\nuniform vec3 uLight;\n${readMarks([HALF_FACE * 2, TOP - CHIN], place)}`,
    // The hood shades the top of it.
    tint: `${GRIME}
diffuseColor.rgb *= 1.0 - 0.85 * smoothstep(0.58, 0.98, vAt.y + abs(vAt.x) * 0.14);
if (!gl_FrontFacing) diffuseColor.rgb *= 0.12;`,
    marks: CUTS,
    glow: /* glsl */ `
float seam = exp(-vWear.w / 0.006) + exp(-vWear.w / 0.03) * 0.14;
/* The two halves of the lip are one sheet to the eye. */
seam *= smoothstep(0.004, 0.03, abs(vWear.z));
totalEmissiveRadiance += uLight * seam * uSeam * (gl_FrontFacing ? 1.0 : 1.6);`,
  });
}

import { BufferAttribute, type BufferGeometry, Color, DoubleSide, MeshPhysicalMaterial } from 'three';

import type { House } from './palette';
import { createSkin, mix, step } from './skin';

const wave = (value: number, seed: number) =>
  Math.sin(value * 1.7 + seed) * 0.5 +
  Math.sin(value * 3.1 + seed * 2.3) * 0.3 +
  Math.sin(value * 5.7 + seed) * 0.2;

/** Says where the embroidery runs: how far a place is from the hem, plus 1, and how far along it. */
function addHem(skin: BufferGeometry, read: (u: number, v: number) => [far: number, along: number]) {
  const uv = skin.getAttribute('uv');
  const hem = new Float32Array(uv.count * 2);
  for (let index = 0; index < uv.count; index++) {
    const [far, along] = read(uv.getX(index), uv.getY(index));
    hem.set([1 + Math.max(0, far), along], index * 2);
  }
  skin.setAttribute('hem', new BufferAttribute(hem, 2));
  return skin;
}

/** Two states of the same sheet: as it is made, and how it lies once it has fallen. */
function createFalling(make: (fallen: 0 | 1) => BufferGeometry): BufferGeometry {
  const [sheet, fallen] = [make(0), make(1)];
  sheet.morphTargetsRelative = true;
  for (const name of ['position', 'normal'] as const) {
    const [from, to] = [sheet.getAttribute(name), fallen.getAttribute(name)];
    const way = Float32Array.from(to.array, (value, index) => value - (from.array[index] ?? 0));
    sheet.morphAttributes[name] = [new BufferAttribute(way, 3)];
  }
  fallen.dispose();
  return sheet;
}

/** The hood: thrown back while the mask closes. Fallen, it hangs over the brow and lies close to the face. */
export const createHood = () => createFalling(drapeHood);

function drapeHood(fallen: 0 | 1): BufferGeometry {
  const hood = createSkin(170, 120, (u, v) => {
    const turn = u * Math.PI;
    const cos = Math.cos(turn);
    const high = Math.sin(turn);
    const side = -Math.sign(cos);
    // The opening is an egg that stands on its point: round over the brow, and closed under the jaw.
    const peak = mix(1.16, 0.84, fallen);
    let x = side * Math.abs(cos) ** 0.72 * mix(1.06, 0.93, fallen);
    let y = -1.56 + (peak + 1.56) * high ** 0.6 + 0.07 * Math.exp(-((x / 0.24) ** 2));
    const low = step(-y, 0.62, 1.5);
    x *= 1 - 0.36 * low;
    const front =
      0.52 +
      mix(0.2, 0.56, fallen) * step(high, 0.35, 1) +
      0.3 * low -
      0.06 * Math.exp(-((y + 0.5) ** 2) / 0.2);
    // The first part is the hem, turned in; the rest goes back over the head.
    const hem = Math.max(0, 1 - v / 0.11);
    const back = Math.max(0, (v - 0.11) / 0.89);
    const close = Math.cos((back * Math.PI) / 2) ** 0.62;
    const loose = step(back, 0.02, 0.2) * (1 - step(back, 0.75, 1));
    const folds = wave(back * 7 + high * 2.2 + u * 2, 1.3) * 0.055 * loose;
    // Behind the opening it lies in folds that run along it, deeper where its weight hangs.
    const drape =
      Math.sin(back * 34 + wave(high * 2.4 + side, 0.7) * 1.6) *
      step(back, 0.01, 0.07) *
      (1 - step(back, 0.3, 0.62)) *
      mix(0.02, 0.036, Math.max(low, 1 - high));
    const roll = Math.sin(hem * Math.PI * 0.5);
    // Heavy cloth stands up behind its own edge, and sinks in again further back.
    const puff =
      1 + mix(0.16, 0.25, fallen) * Math.sin(Math.min(1, back * 1.75) * Math.PI) ** 0.8 * (1 - low);
    // At the neck it goes around the collar of the armour before it goes back.
    const belly = side * low * Math.sin(Math.min(1, back * 1.25) * Math.PI) * 0.52;
    x = x * (close * (1 + (puff - 1) * 0.62) + folds + drape) * (1 - roll * 0.1) + belly;
    // Only the upper half closes over the head. The lower one hangs down behind the neck.
    if (y > 0.05) y = 0.05 + (y - 0.05) * (close * puff + folds * 0.8 + drape) * (1 - roll * 0.055);
    else y += low * (0.16 * Math.sin(back * Math.PI) + drape * 0.8) + roll * 0.05 * low;
    const z =
      mix(front, -1.24, Math.sin((back * Math.PI) / 2)) -
      (1 - Math.cos(hem * Math.PI * 0.5)) * 0.2 +
      drape * 0.7;
    return [x, y, z];
  });
  return addHem(hood, (u, v) => [(v - 0.012) * 1.25, u * 6.6]);
}

/** The cloak. Once the armour is complete it settles forward over the shoulders. */
export const createMantle = () => createFalling(drapeMantle);

function drapeMantle(fallen: 0 | 1): BufferGeometry {
  const mantle = createSkin(260, 110, (u, t) => {
    // Around the back, from the left edge of the opening to the right one.
    const opening = mix(0.62, 0.8, step(t, 0.1, 0.5)) - 0.13 * fallen * step(t, 0.12, 0.3);
    const angle = mix(opening, Math.PI * 2 - opening, u);
    const shoulder = step(t, 0, 0.2);
    const fall = step(t, 0.14, 1);
    const [wide, deep] = [
      mix(0.74, 1.86, shoulder) + fall * 0.42,
      mix(0.7, 1.02, shoulder) + fall * 0.55 + 0.16 * fallen * step(t, 0.1, 0.4),
    ];
    const y = -1.12 - 0.62 * shoulder ** 1.5 - 4.3 * Math.max(0, t - 0.16) ** 1.04;
    const folds =
      (Math.sin(angle * 15 + wave(angle, 2) * 2) * 0.62 + Math.sin(angle * 27 + 1.4) * 0.26) *
      (0.012 + 0.15 * step(t, 0.12, 0.85));
    const edge = Math.min(u, 1 - u);
    const hem = Math.max(0, 1 - edge / 0.012) * 0.07;
    const out = 1 + folds / 1.4 - hem;
    return [Math.sin(angle) * wide * out, y, Math.cos(angle) * deep * out - shoulder * 0.06];
  });
  return addHem(mantle, (u, t) => [(Math.min(u, 1 - u) - 0.004) * 8.5, t * 5]);
}

/** What is worn under the armour, down to the floor. Nobody looks at it, but without it there are holes. */
export function createTunic(): BufferGeometry {
  return createSkin(240, 50, (u, v) => {
    const angle = (u - 0.5) * Math.PI * 1.5;
    const y = mix(-1.05, -6, v);
    const neck = step(y, -1.6, -1.15);
    const skirt = step(-y, 2.7, 5.4);
    // Quilted over the chest, and pleated below the belt.
    const quilt = Math.abs(Math.sin(angle * 11)) ** 0.5 * 0.035 * (1 - neck);
    const pleat = 1 + quilt * (1 - skirt) + Math.sin(angle * 13) * 0.05 * skirt;
    const wide = (mix(0.8, 0.42, neck) + skirt * 0.5) * pleat;
    const deep = (mix(0.46, 0.4, neck) + skirt * 0.42) * pleat;
    return [Math.sin(angle) * wide, y, Math.cos(angle) * deep];
  });
}

export type Cloth = MeshPhysicalMaterial & { time: { value: number }; stir: { value: number } };

/** Thick wool that takes the light softly, with a weave you see up close. It breathes in the draught. */
export function createCloth(house: House): Cloth {
  const time = { value: 0 };
  const stir = { value: 0 };
  const material = new MeshPhysicalMaterial({
    color: new Color(house.cloth).lerp(new Color('#5d625c'), 0.22).multiplyScalar(1.35),
    roughness: 0.97,
    sheen: 0.8,
    sheenRoughness: 0.62,
    sheenColor: new Color(house.cloth).lerp(new Color('#8b948a'), 0.35),
    envMapIntensity: 0.4,
    specularIntensity: 0.25,
    side: DoubleSide,
  });
  const gilt = { value: new Color(house.gilt) };
  const fold = { value: new Color(house.fold) };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTime: time, uStir: stir, uFold: fold, uGilt: gilt });
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTime, uStir;\nattribute vec2 hem;\nvarying vec2 vHem;\nvarying vec2 vWeave;\nvarying vec3 vAt;',
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `#include <begin_vertex>
        vWeave = uv; vAt = position; vHem = hem;
        float loose = smoothstep(-1.5, -4.2, position.y);
        float draught = sin(position.x * 1.9 + uTime * 0.9 + position.y * 1.1) * 0.6 + sin(position.x * 4.3 - uTime * 1.4 + position.y * 2.0) * 0.4;
        transformed += normal * draught * (0.012 + loose * 0.1) * (1.0 + uStir * 2.6);
        transformed.x += loose * (sin(uTime * 0.5 + position.y) * 0.07 + uStir * 0.16);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 uFold, uGilt;\nvarying vec2 vHem;\nvarying vec2 vWeave;\nvarying vec3 vAt;',
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        vec2 thread = vec2(vAt.x + vAt.z, vAt.y) * 150.0;
        float near = 1.0 - smoothstep(4.0, 8.0, length(vViewPosition));
        float weave = near * sin(thread.x + sin(thread.y * 0.5) * 0.6) * sin(thread.y);
        float worn = sin(vAt.x * 3.1 + vAt.y * 2.3) * 0.5 + 0.5;
        diffuseColor.rgb = mix(diffuseColor.rgb, uFold, gl_FrontFacing ? worn * 0.3 : 0.86);
        diffuseColor.rgb *= 0.92 + weave * 0.1;
        /* Gold thread along the hem: two cords, and a chain of diamonds between them. */
        float far = vHem.x - 1.0;
        float soft = max(fwidth(far), 0.0015);
        float cords = 1.0 - smoothstep(0.006, 0.006 + soft, min(abs(far - 0.035), abs(far - 0.145)));
        vec2 stone = vec2((fract(vHem.y / 0.13) - 0.5) * 0.13, far - 0.09);
        float ring = abs(abs(stone.x) * 0.72 + abs(stone.y) - 0.034);
        float chain = 1.0 - smoothstep(0.005, 0.005 + soft, ring);
        chain = max(chain, 1.0 - smoothstep(0.008, 0.008 + soft, length(stone)));
        float gold = max(cords, chain) * step(0.004, far);
        float stitch = 0.75 + 0.35 * sin((vHem.y + far) * 420.0) * near;
        diffuseColor.rgb = mix(diffuseColor.rgb, uGilt * stitch, gold);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.42, gold);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(metalness, 0.85, gold);')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = normalize(normal + vec3(cos(thread.x), cos(thread.y), 0.0) * 0.1 * near);',
      );
  };
  return Object.assign(material, { time, stir });
}

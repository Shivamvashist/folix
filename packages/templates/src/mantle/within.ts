import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  Points,
  ShaderMaterial,
  SphereGeometry,
} from 'three';

import { createDice } from '../three/paint';
import { Gaze } from './gaze';
import { browAt, readEye, readRelief, toAngle, toHead } from './visage';

const EMBERS = 3400;

/** What is under the mask: nobody. The dark, two eyes, and embers that remember a face. */
export class Within {
  readonly body = new Group();
  private readonly gaze: Gaze;
  private readonly embers: Points<BufferGeometry, ShaderMaterial>;

  constructor(light: string) {
    const dark = new Mesh(createDark(), new MeshBasicMaterial({ color: '#000', fog: false }));
    this.gaze = new Gaze(light);
    this.embers = createEmbers(light);
    this.body.add(dark, this.gaze.body, this.embers);
  }

  /** `power` is how bright the eyes burn, `wild` how much of that gets out, `bare` how much of the mask is off. */
  step(time: number, power: number, wild: number, bare: number, look: { x: number; y: number }): void {
    this.gaze.step(time, power, wild, bare, look);
    const { uBare, uTime } = this.embers.material.uniforms;
    if (uBare) uBare.value = bare;
    if (uTime) uTime.value = time;
    this.embers.visible = bare > 0.01;
  }
}

/** The inside of the head: the same head, a little smaller, so no gap shows what is behind it. */
function createDark(): SphereGeometry {
  const dark = new SphereGeometry(1, 48, 32);
  const place = dark.getAttribute('position');
  for (let index = 0; index < place.count; index++) {
    const y = -0.1 + place.getY(index) * 1.16;
    const angle = Math.atan2(place.getX(index), place.getZ(index));
    const [x, , z] = toHead(Math.max(-1.5, Math.min(1.5, angle)), y, -0.19);
    const thin = Math.sqrt(Math.max(0, 1 - Math.abs(place.getY(index)) ** 6));
    place.setXYZ(index, x * thin, y, (Math.abs(angle) > 1.5 ? -0.1 : z) * thin);
  }
  return dark;
}

function createEmbers(light: string): Points<BufferGeometry, ShaderMaterial> {
  const dice = createDice(311);
  const [place, seed] = [new Float32Array(EMBERS * 3), new Float32Array(EMBERS)];
  for (let index = 0; index < EMBERS; index++) {
    let [x, y] = [0, 0];
    // More of them along the features, and none where the eyes are.
    for (let attempt = 0; attempt < 12; attempt++) {
      [x, y] = [(dice() * 2 - 1) * 0.66, -1.08 + dice() * 1.95];
      const eye = readEye(x, y);
      const line = Math.min(
        Math.abs(y - browAt(Math.abs(x)) - 0.03) * 1.3,
        Math.abs(eye - 0.02),
        Math.hypot(x * 1.6, (y + 0.02) * 0.4) + 0.02,
        Math.hypot(x * 0.35, y + 0.62),
        Math.abs(Math.abs(x) - 0.62 - Math.min(0, y + 0.1) * 0.36),
      );
      if (eye > 0.012 && dice() < 0.13 + Math.exp(-line / 0.045)) break;
    }
    const plate =
      y > browAt(Math.abs(x)) || (Math.abs(x) < 0.12 && y > -0.33) ? 'brow' : x < 0 ? 'left' : 'right';
    const out = readRelief(plate, x, y, 1) - 0.1;
    place.set(toHead(toAngle(x, y), y, out), index * 3);
    seed[index] = dice();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(place, 3));
  geometry.setAttribute('seed', new BufferAttribute(seed, 1));
  const embers = new Points(
    geometry,
    new ShaderMaterial({
      uniforms: { uLight: { value: new Color(light) }, uBare: { value: 0 }, uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
attribute float seed;
uniform float uBare, uTime;
varying float vHeat;
void main() {
  float beat = fract(seed * 7.0 + uTime * (0.1 + seed * 0.2));
  /* Each one glows, comes loose, drifts up and goes out, and begins again. */
  float loose = smoothstep(0.55, 1.0, beat) * step(0.6, fract(seed * 13.0));
  vec3 at = position;
  at += vec3(sin(uTime * 1.3 + seed * 40.0) * 0.05, 0.34, 0.1) * loose;
  at += normalize(position) * (1.0 - uBare) * 0.12;
  vHeat = uBare * (0.35 + 0.65 * sin(beat * 3.14159)) * (1.0 - loose) * (0.5 + 0.5 * fract(seed * 31.0));
  vec4 seen = modelViewMatrix * vec4(at, 1.0);
  gl_Position = projectionMatrix * seen;
  gl_PointSize = projectionMatrix[1][1] * (0.9 + 1.8 * fract(seed * 17.0)) * 5.2 / -seen.z;
}`,
      fragmentShader: /* glsl */ `
uniform vec3 uLight;
varying float vHeat;
void main() {
  float far = length(gl_PointCoord - 0.5);
  float dot_ = smoothstep(0.5, 0.05, far);
  gl_FragColor = vec4(mix(uLight, vec3(1.0), 0.25 * vHeat) * dot_ * vHeat * 0.85, 1.0);
}`,
    }),
  );
  embers.frustumCulled = false;
  return embers;
}

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
} from 'three';

import { EYE, toAngle, toHead } from './visage';

const NOISE = /* glsl */ `
float hash(float n) { return fract(sin(n * 127.1) * 43758.5); }
float wave(float a) { float i = floor(a), f = fract(a); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }
`;

/** Both layers know where they are on the face, so the fire is always in the middle of its opening. */
const ON_FACE = /* glsl */ `
attribute vec2 face;
varying vec2 vFace;
void main() {
  vFace = face;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/** White fire in the middle, burning threads around it, and rings that turn. No white, no lid. */
const FIRE = /* glsl */ `
varying vec2 vFace;
uniform vec3 uLight;
uniform vec2 uGaze;
uniform float uPower, uTime, uBare;
${NOISE}
void main() {
  vec2 p = vFace - vec2(${EYE.x}, ${EYE.y}) - uGaze;
  /* It leans with the brow, long and narrow, as an eye that is angry. */
  p = vec2(p.x * 0.93 + p.y * 0.36, p.y * 0.93 - p.x * 0.36) / vec2(0.086, 0.046);
  float far = length(p);
  float turn = atan(p.y, p.x) * 3.0 + 40.0;
  float threads = 0.35 + 1.1 * wave(turn * 3.0 + uTime * 0.7) * wave(turn * 7.0 - uTime * 1.1 + 90.0);
  float beat = 0.93 + 0.07 * sin(uTime * 7.0) * wave(uTime * 3.0);
  float core = smoothstep(1.0, 0.2, far) * beat;
  float iris = smoothstep(2.3, 0.9, far) * smoothstep(0.45, 1.0, far);
  /* Below it the light lies in rings, as on water. */
  float ring = (smoothstep(0.2, 0.0, abs(far - 1.75)) + 0.6 * smoothstep(0.16, 0.0, abs(far - 2.5))) * smoothstep(0.3, -0.9, p.y);
  float smoke = wave(vFace.x * 26.0 + uTime * 0.6) * wave(vFace.y * 34.0 - uTime * 1.2 + 7.0);
  float mist = (0.1 + 0.6 * exp(-far * 0.62)) * (0.6 + 0.9 * smoke);
  /* With the mask off there is no opening to fill, and the fire ends by itself. */
  mist *= mix(1.0, smoothstep(3.0, 0.8, far), uBare);
  vec3 hot = mix(uLight, vec3(1.0), 0.72);
  vec3 colour = uLight * (mist * 0.7 + iris * threads * 0.8 + ring * 0.24) + hot * core * 2.2;
  /* The brow throws its shade into the top of the opening. */
  float lid = vFace.x < 0.45 ? 0.108 + (vFace.x - 0.17) * 0.52 : 0.254 + (vFace.x - 0.45) * 0.1;
  colour *= mix(mix(0.4, 1.0, smoothstep(0.0, 0.05, lid - vFace.y)), 1.0, uBare);
  gl_FragColor = vec4(colour * uPower, 1.0);
}`;

/** What the opening cannot hold: threads of lightning that crawl up to the temple. */
const ARCS = /* glsl */ `
varying vec2 vFace;
uniform vec3 uLight;
uniform float uPower, uTime, uWild, uSeed;
${NOISE}
float arc(vec2 from, vec2 to, float seed) {
  vec2 way = to - from; float size = length(way); way /= size;
  vec2 p = vFace - from;
  float along = dot(p, way) / size;
  float beat = floor(uTime * 11.0 + seed * 3.0);
  float on = step(1.0 - 0.34 - uWild * 0.5, hash(floor(uTime * 2.6 + seed) + seed * 9.0));
  float t = along * 7.0 + seed * 17.0 + beat * 5.0;
  float aside = dot(p, vec2(-way.y, way.x));
  aside += ((wave(t * 0.7) - 0.5) * 0.11 + (wave(t * 1.9) - 0.5) * 0.028) * smoothstep(0.0, 0.25, along);
  float line = exp(-abs(aside) / 0.0032) + 0.22 * exp(-abs(aside) / 0.017);
  return line * on * smoothstep(-0.02, 0.04, along) * smoothstep(1.0, 0.45, along) * (0.6 + 0.4 * hash(beat));
}
void main() {
  float light = arc(vec2(0.57, 0.24), vec2(0.7, 0.56), 1.0 + uSeed) + arc(vec2(0.6, 0.2), vec2(0.745, 0.33), 2.3 + uSeed);
  light += arc(vec2(0.46, 0.22), vec2(0.6, 0.47), 4.1 + uSeed) * 0.8 + arc(vec2(0.24, 0.05), vec2(0.15, -0.14), 6.7 + uSeed) * 0.6;
  gl_FragColor = vec4(mix(uLight, vec3(1.0), 0.25) * light * uPower * (0.55 + uWild), 1.0);
}`;

/** The streak a very bright light draws across a lens, and the haze around it. */
const FLARE = /* glsl */ `
varying vec2 vUv;
uniform vec3 uLight;
uniform float uPower, uTime;
void main() {
  vec2 p = (vUv - 0.5) * vec2(1.5, 0.8);
  float beat = 0.9 + 0.1 * sin(uTime * 9.0);
  float streak = exp(-abs(p.y) * 150.0) * exp(-abs(p.x) * 5.4) * 0.8 * beat;
  float haze = exp(-length(p * vec2(1.0, 1.25)) * 10.5) * 0.2;
  float edge = smoothstep(0.75, 0.5, abs(p.x)) * smoothstep(0.4, 0.25, abs(p.y));
  gl_FragColor = vec4(uLight * (streak + haze) * edge * uPower, 1.0);
}`;

/**
 * A piece of the face from the front, as fine as it needs to be: `out` in front of the head, and `back`
 * straight behind that, so what is on it stays in the opening it belongs to.
 */
function createPatch(side: number, [x0, y0, x1, y1]: readonly number[], out: number, back: number) {
  const [across, up] = [28, 14];
  const [place, face, faces]: [number[], number[], number[]] = [[], [], []];
  for (let j = 0; j <= up; j++)
    for (let i = 0; i <= across; i++) {
      const x = (x0 ?? 0) + ((x1 ?? 0) - (x0 ?? 0)) * (i / across);
      const y = (y0 ?? 0) + ((y1 ?? 0) - (y0 ?? 0)) * (j / up);
      const [px, py, pz] = toHead(toAngle(x, y), y, out);
      place.push(px * side, py, pz - back);
      face.push(x, y);
      if (i === across || j === up) continue;
      const at = j * (across + 1) + i;
      const above = at + across + 1;
      faces.push(
        ...(side > 0
          ? [at, at + 1, above, above, at + 1, above + 1]
          : [at, above, at + 1, above, above + 1, at + 1]),
      );
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
  geometry.setAttribute('face', new BufferAttribute(new Float32Array(face), 2));
  geometry.setIndex(faces);
  return geometry;
}

/** Two eyes that are fire. They fill the openings of the mask, and look at things. */
export class Gaze {
  readonly body = new Group();
  private readonly uniforms: {
    uLight: { value: Color };
    uPower: { value: number };
    uTime: { value: number };
    uWild: { value: number };
    uBare: { value: number };
  };
  private readonly ways: { side: number; gaze: Vector2 }[] = [];

  constructor(light: string) {
    this.uniforms = {
      uLight: { value: new Color(light) },
      uPower: { value: 0 },
      uTime: { value: 0 },
      uWild: { value: 0 },
      uBare: { value: 0 },
    };
    const over = { transparent: true, depthWrite: false, blending: AdditiveBlending };
    for (const side of [-1, 1]) {
      const gaze = new Vector2();
      this.ways.push({ side, gaze });
      const fire = new Mesh(
        createPatch(side, [0.13, -0.04, 0.67, 0.31], -0.025, 0.088),
        new ShaderMaterial({
          uniforms: { ...this.uniforms, uGaze: { value: gaze } },
          vertexShader: ON_FACE,
          fragmentShader: FIRE,
        }),
      );
      const arcs = new Mesh(
        createPatch(side, [0.1, -0.16, 0.745, 0.6], 0.125, 0),
        new ShaderMaterial({
          uniforms: { ...this.uniforms, uSeed: { value: side * 0.37 } },
          vertexShader: ON_FACE,
          fragmentShader: ARCS,
          ...over,
        }),
      );
      const flare = new Mesh(
        new PlaneGeometry(1.5, 0.8),
        new ShaderMaterial({
          uniforms: this.uniforms,
          vertexShader:
            'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: FLARE,
          ...over,
        }),
      );
      const [x, y, z] = toHead(toAngle(EYE.x, EYE.y), EYE.y, 0);
      flare.position.set(x * side, y, z + 0.2);
      flare.renderOrder = arcs.renderOrder = 2;
      this.body.add(fire, arcs, flare);
    }
  }

  /** `wild` is how much of the fire gets out, and `bare` how much of the mask is off, 0 to 1. */
  step(time: number, power: number, wild: number, bare: number, look: { x: number; y: number }): void {
    this.uniforms.uPower.value = power;
    this.uniforms.uTime.value = time;
    this.uniforms.uWild.value = wild;
    this.uniforms.uBare.value = bare;
    // On the face both openings count outwards, so one of them looks the other way.
    for (const { side, gaze } of this.ways) gaze.set(look.x * 0.075 * side - 0.004, look.y * 0.026);
  }
}

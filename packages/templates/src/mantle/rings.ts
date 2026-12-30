import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  type Material,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  RepeatWrapping,
  ShaderMaterial,
  TorusGeometry,
  Euler,
} from 'three';

import type { House } from './palette';

const [WIDE, HIGH] = [4096, 128];
/** The largest ring, and how much smaller each next one is. */
const [LARGEST, STEP] = [1.72, 0.19];
const FACING = new Quaternion().setFromEuler(new Euler(0.32, 0, 0.04));

/** The skills of one group, written around a ring as often as they fit. */
function engrave(items: readonly string[], font: string, radius: number): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = WIDE;
  canvas.height = HIGH;
  const pen = canvas.getContext('2d');
  if (pen) {
    pen.fillStyle = '#fff';
    pen.textBaseline = 'middle';
    pen.font = `500 ${HIGH * 0.66}px ${font}`;
    // As wide as it will be on the ring, so letters are not stretched on a small one.
    const squeeze = WIDE / ((Math.PI * 2 * radius * HIGH) / BAND);
    const line = items.map((item) => `${item}   \u2726   `).join('') || '\u2726   ';
    const long = pen.measureText(line).width * squeeze;
    const times = Math.max(1, Math.round(WIDE / long));
    const fit = WIDE / (long * times);
    pen.scale(squeeze * fit, 1);
    for (let index = 0; index < times; index++) {
      pen.fillText(line, (index * WIDE) / times / (squeeze * fit), HIGH * 0.54);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}
const BAND = 0.17;

type Ring = {
  body: Group;
  band: Mesh<CylinderGeometry, MeshBasicMaterial>;
  rest: Quaternion;
  pace: number;
  glow: number;
};

/** Rings of light around a small sun, one for each group of skills, with the skills written on them. */
export class Rings {
  readonly body = new Group();
  private readonly rings: Ring[];
  private readonly sun: Mesh<IcosahedronGeometry, ShaderMaterial>;
  private readonly light: Color;

  constructor(groups: readonly (readonly string[])[], font: string, metal: Material, house: House) {
    this.light = new Color(house.light);
    this.rings = groups.map((items, index) => {
      const radius = LARGEST - index * Math.min(STEP, 1.05 / Math.max(1, groups.length));
      const body = new Group();
      const texture = engrave(items, font, radius);
      const band = new Mesh(
        new CylinderGeometry(radius, radius, BAND, 160, 1, true),
        new MeshBasicMaterial({
          map: texture,
          color: this.light,
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
          side: DoubleSide,
        }),
      );
      body.add(band);
      for (const side of [-1, 1]) {
        const edge = new Mesh(new TorusGeometry(radius, 0.011, 8, 160), metal);
        edge.rotation.x = Math.PI / 2;
        edge.position.y = (side * BAND) / 2 + side * 0.012;
        body.add(edge);
      }
      this.body.add(body);
      const rest = new Quaternion().setFromEuler(
        new Euler(0.5 + index * 1.05, index * 0.8, index * 0.62 - 0.35),
      );
      return { body, band, rest, pace: (index % 2 === 0 ? 1 : -1) * (0.11 + index * 0.02), glow: 0 };
    });
    this.sun = new Mesh(
      new IcosahedronGeometry(0.2, 32),
      new ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uLight: { value: this.light }, uPower: { value: 1 } },
        vertexShader: /* glsl */ `
          uniform float uTime; varying vec3 vN; varying float vH;
          float wave(vec3 p) { return sin(p.x * 9.0 + uTime * 1.7) * sin(p.y * 8.0 - uTime * 1.3) * sin(p.z * 10.0 + uTime); }
          void main() {
            vH = wave(normal) * 0.6 + wave(normal * 2.1 + 4.0) * 0.4; vN = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * vH * 0.022, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uLight; uniform float uPower; varying vec3 vN; varying float vH;
          void main() {
            float edge = pow(1.0 - abs(vN.z), 1.6);
            gl_FragColor = vec4(uLight * (0.1 + edge * 1.1 + smoothstep(0.1, 0.6, vH) * 0.9) * uPower, 1.0);
          }`,
      }),
    );
    this.body.add(this.sun);
  }

  /** `chosen` is the group somebody points at: its ring turns to them and shines. */
  step(seconds: number, time: number, chosen: number, isPlain: boolean): boolean {
    let isMoving = false;
    const share = isPlain ? 1 : 1 - Math.exp(-seconds * 4.2);
    this.rings.forEach((ring, index) => {
      const target = index === chosen ? 1 : 0;
      ring.glow += (target - ring.glow) * share;
      if (Math.abs(target - ring.glow) > 0.003) isMoving = true;
      ring.body.quaternion.slerpQuaternions(ring.rest, FACING, ring.glow);
      if (!isPlain) ring.band.rotation.y = time * ring.pace;
      const dim = chosen >= 0 && index !== chosen ? 0.22 : 0.62;
      ring.band.material.color.copy(this.light).multiplyScalar(dim + ring.glow * 1.5);
    });
    this.sun.material.uniforms.uTime = { value: isPlain ? 1 : time };
    this.sun.material.uniforms.uPower = { value: chosen >= 0 ? 1.7 : 1 };
    return isMoving;
  }
}

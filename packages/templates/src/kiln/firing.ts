import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PointLight,
  Points,
  PointsMaterial,
  RepeatWrapping,
  Sprite,
  SpriteMaterial,
} from 'three';

import { Act, castShadows, ease, Spring, type View } from '../three/act';
import type { Clay } from './clay';
import { createDice, paint } from '../three/paint';
import type { Studio } from './glazes';
import { LivePot } from './pots';
import { Roll } from './roll';
import { THROWN } from './shape';
import { getDaylight } from './studio';

const EMBERS = 70;
const HALF_WIDE = 1.02;
/** How far the pot turns from the first role to the last, in radians. */
const ROLLED = 7;

/** Fire bricks, a little uneven, with the soot of many firings in the joints. */
function paintBricks() {
  const texture = paint(1024, 1024, (pen) => {
    const dice = createDice(5);
    pen.fillStyle = '#5b463b';
    pen.fillRect(0, 0, 1024, 1024);
    const [wide, high] = [128, 64];
    for (let row = 0; row < 16; row++) {
      for (let column = -1; column < 8; column++) {
        const x = column * wide + (row % 2) * (wide / 2);
        const light = 50 + dice() * 13;
        pen.fillStyle = `hsl(${20 + dice() * 9} ${24 + dice() * 12}% ${light * 0.72}%)`;
        pen.beginPath();
        pen.roundRect(
          x + 2 + dice() * 1.5,
          row * high + 2 + dice(),
          wide - 5 - dice() * 2,
          high - 5 - dice() * 1.5,
          4,
        );
        pen.fill();
        for (let spot = 0; spot < 16; spot++) {
          pen.fillStyle = `rgb(50 30 22 / ${dice() * 0.28})`;
          pen.beginPath();
          pen.arc(x + 8 + dice() * 110, row * high + 8 + dice() * 46, 0.8 + dice() * 3, 0, 7);
          pen.fill();
        }
      }
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

function paintGlow() {
  return paint(256, 256, (pen) => {
    const light = pen.createRadialGradient(128, 128, 0, 128, 128, 128);
    light.addColorStop(0, 'rgb(255 170 80 / 0.95)');
    light.addColorStop(0.35, 'rgb(255 110 30 / 0.42)');
    light.addColorStop(1, 'rgb(255 70 0 / 0)');
    pen.fillStyle = light;
    pen.fillRect(0, 0, 256, 256);
  });
}

/** Inside the kiln. It is as hot as it gets when somebody arrives, and cools as they read on. */
export class Firing extends Act {
  private readonly pot: LivePot;
  private readonly bricks: MeshStandardMaterial;
  private readonly shelfSkin = new MeshStandardMaterial({ color: '#8d7c6d', roughness: 0.96 });
  private readonly fire = new PointLight('#ff6a1c', 0, 9, 1.7);
  private readonly day = new DirectionalLight('#f4f7ff', 0);
  private readonly halo: Sprite;
  private readonly embers: Points<BufferGeometry, PointsMaterial>;
  private readonly sparks: { x: number; z: number; rise: number; at: number }[];
  private readonly stoked = new Spring(0, 30, 9);
  private readonly roll = new Roll();
  private heat: number | null = null;
  private blow = 0;
  private time = 0;

  constructor(
    private readonly clay: Clay,
    studio: Studio,
  ) {
    super();
    this.look = 'film';
    this.exposure = 1.05;
    this.pot = new LivePot(studio);
    this.pot.turn(THROWN, clay.touch);
    this.pot.material.uniforms.uLine.value = 0.14;

    this.bricks = new MeshStandardMaterial({ map: paintBricks(), roughness: 0.95, side: BackSide });
    this.bricks.bumpMap = this.bricks.map;
    this.bricks.bumpScale = 1.6;
    this.bricks.emissive.set('#ff4a10');
    this.bricks.emissiveMap = this.bricks.map;
    const chamber = new Mesh(
      new CylinderGeometry(2.1, 2.1, 6, 64, 1, true, Math.PI / 2, Math.PI),
      this.bricks,
    );
    chamber.position.y = 1.6;
    this.shelfSkin.emissive.set('#ff3c08');
    const shelf = new Mesh(new CylinderGeometry(1.62, 1.62, 0.12, 72), this.shelfSkin);
    shelf.position.y = -0.06;
    for (const angle of [0.5, 2.64, 4.71]) {
      const prop = new Mesh(new CylinderGeometry(0.13, 0.13, 1.4, 20), this.shelfSkin);
      prop.position.set(Math.cos(angle) * 1.3, -0.8, Math.sin(angle) * 1.3);
      this.scene.add(prop);
    }
    castShadows(shelf);

    this.halo = new Sprite(
      new SpriteMaterial({
        map: paintGlow(),
        blending: AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    this.halo.scale.setScalar(5.8);
    this.halo.position.set(0, 0.9, -1.63);

    const dice = createDice(17);
    this.sparks = Array.from({ length: EMBERS }, () => ({
      x: (dice() - 0.5) * 2.4,
      z: (dice() - 0.5) * 2 + 0.2,
      rise: 0.35 + dice() * 0.8,
      at: dice(),
    }));
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(EMBERS * 3), 3));
    this.embers = new Points(
      geometry,
      new PointsMaterial({
        color: '#ffb35c',
        size: 0.036,
        blending: AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    this.embers.frustumCulled = false;

    this.fire.position.set(0, 0.85, 0);
    this.day.position.set(-2.6, 3.4, 5);
    this.day.castShadow = true;
    this.day.shadow.mapSize.set(512, 512);
    this.day.shadow.radius = 6;
    this.day.shadow.normalBias = 0.03;
    Object.assign(this.day.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -1.5, near: 1, far: 12 });
    this.scene.environment = getDaylight();
    this.scene.add(chamber, shelf, this.pot.body, this.halo, this.embers, this.fire, this.day);
  }

  step(seconds: number, view: View): boolean {
    const isPlain = view.isCalm || view.isStill;
    this.time += seconds;
    const target = 1 - ease(view.progress, 0.08, 0.94) * 0.999;
    this.heat =
      isPlain || this.heat === null
        ? target
        : this.heat + (target - this.heat) * (1 - Math.exp(-seconds * 4));
    this.blow = Math.max(0, this.blow - seconds * 1.6);
    const isStoked = this.stoked.step(seconds, this.blow > 0 ? 0.6 : 0);
    const flicker = isPlain ? 0 : Math.sin(this.time * 9) * 0.012 + Math.sin(this.time * 23) * 0.008;
    const heat = Math.min(1, Math.max(0, this.heat + this.stoked.value));
    const hot = heat * (1 + flicker * heat);

    this.pot.material.uniforms.uHeat.value = heat < 0.012 ? 0 : hot;
    this.bricks.emissiveIntensity = hot * hot * 0.16;
    this.shelfSkin.emissiveIntensity = hot * hot * 0.09;
    this.fire.intensity = hot * hot * 11;
    this.halo.material.opacity = hot * hot * 0.55;
    const cool = (1 - heat) * (1 - heat);
    this.day.intensity = 0.05 + cool * 1.5;
    this.scene.environmentIntensity = 0.03 + cool * 0.27;
    this.fly(seconds * (1 + this.stoked.value * 5), heat, isPlain);
    this.pot.body.rotation.y += this.roll.step(seconds, view.progress, isPlain) * ROLLED;
    if (!isPlain) this.pot.body.rotation.y += seconds * 0.16;
    this.frame();
    return !isPlain || isStoked;
  }

  private fly(seconds: number, heat: number, isPlain: boolean) {
    const place = this.embers.geometry.getAttribute('position') as BufferAttribute;
    this.sparks.forEach((spark, index) => {
      spark.at = (spark.at + seconds * spark.rise * 0.34) % 1;
      const sway = Math.sin(this.time * 1.4 + index) * 0.09;
      place.setXYZ(index, spark.x + sway, spark.at * 3.4 - 0.2, spark.z);
    });
    place.needsUpdate = true;
    this.embers.visible = !isPlain && heat > 0.06;
    this.embers.material.opacity = Math.min(1, heat * 1.3);
  }

  private frame() {
    const { height } = this.pot.curve;
    const far = Math.max(5.4, HALF_WIDE / (Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect));
    this.camera.position.set(0, height * 0.52 + 0.5, far);
    this.camera.lookAt(0, height * 0.52, 0);
  }

  reshape(): void {
    this.pot.turn(THROWN, this.clay.touch);
  }

  /** Air on the coals: it flares up, and dies down again. */
  stoke(): void {
    this.blow = 1;
  }

  override dispose(): void {
    super.dispose();
    this.halo.material.map?.dispose();
    this.halo.material.dispose();
  }
}

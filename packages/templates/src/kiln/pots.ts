import { Group, Mesh } from 'three';

import { castShadows } from '../three/act';
import { GlazeMaterial } from './glaze-material';
import type { Glaze, Studio } from './glazes';
import { createHandle, createLid, PotGeometry, toRows } from './pot-geometry';
import { type Curve, type Form, getRings, shaped, throwPot, THROWN, type Touch } from './shape';

/** The clay on the wheel changes all the time, so it is measured at fewer heights than a finished pot. */
const LIVE_DETAIL = 56;

export type Pot = { body: Group; material: GlazeMaterial };

/** A finished piece: a form with its handles and its lid, and a ring for every point. */
export function createPiece(form: Form, ringCount: number, glaze: Glaze, studio: Studio, seed: number): Pot {
  const { curve } = form;
  const rings = getRings(form.rings, ringCount);
  const material = new GlazeMaterial({ glaze, clay: studio.clay, fired: studio.fired, seed, rings });
  const body = new Group();
  const wall = new PotGeometry(toRows(curve, { rings, detail: 96 }), form.flutes ? 180 : 120, form.flutes);
  body.add(new Mesh(wall, material));
  for (const handle of form.handles) body.add(new Mesh(createHandle(curve, handle), material));
  if (form.hasLid) body.add(new Mesh(createLid(form), material));
  castShadows(body);
  return { body, material };
}

/** The pot that is made on the page. It is the same one from the wheel to the end. */
export class LivePot {
  readonly body = new Group();
  readonly material: GlazeMaterial;
  private readonly geometry: PotGeometry;
  curve: Curve = throwPot(0);

  constructor(studio: Studio) {
    const [glaze] = studio.glazes;
    this.material = new GlazeMaterial({ glaze, clay: studio.clay, fired: studio.fired, seed: 4 });
    this.geometry = new PotGeometry(toRows(this.curve, { detail: LIVE_DETAIL }), 96);
    const wall = new Mesh(this.geometry, this.material);
    wall.frustumCulled = false;
    this.body.add(wall);
    castShadows(this.body);
  }

  /** Turns the clay into the shape it has at a moment of the throwing, with the marks of a hand. */
  turn(progress: number, touch: Touch, give?: { at: number; by: number }): void {
    const curve = shaped(throwPot(progress), touch, Math.min(1, Math.max(0, progress - THROWN + 1.4) / 1.4));
    if (give && give.by !== 0) {
      curve.radii = curve.radii.map((radius, step) => {
        const away = (step / (curve.radii.length - 1) - give.at) / 0.09;
        return radius * (1 + give.by * Math.exp(-away * away));
      });
    }
    this.curve = curve;
    this.geometry.turn(toRows(curve, { detail: LIVE_DETAIL }));
  }
}

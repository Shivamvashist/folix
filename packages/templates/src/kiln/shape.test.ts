import { describe, expect, it } from 'vitest';

import { toInitials } from './initials';
import { toRows } from './pot-geometry';
import {
  FORMS,
  getForm,
  getRings,
  press,
  radiusAt,
  shaped,
  smooth,
  STEPS,
  throwPot,
  THROWN,
  untouched,
} from './shape';

const vase = throwPot(THROWN);

describe('smooth', () => {
  it('goes through every knot and never swings past two of them', () => {
    const knots = [
      [0, 1],
      [0.4, 3],
      [0.5, 3],
      [1, 0.5],
    ] as const;
    for (const [at, value] of knots) expect(smooth(knots, at)).toBeCloseTo(value);
    for (let at = 0; at <= 1; at += 0.01) {
      expect(smooth(knots, at)).toBeLessThanOrEqual(3.0001);
      expect(smooth(knots, at)).toBeGreaterThanOrEqual(0.4999);
    }
  });
});

describe('throwPot', () => {
  it('starts as a solid lump and ends hollow, tall and thin', () => {
    expect(throwPot(0).depth).toBe(0);
    expect(vase.depth).toBe(1);
    expect(vase.height).toBeGreaterThan(throwPot(0).height);
    expect(vase.wall).toBeLessThan(throwPot(2).wall);
  });

  it('stays inside its own start and end', () => {
    expect(throwPot(-3)).toEqual(throwPot(0));
    expect(throwPot(99)).toEqual(vase);
  });
});

describe('press', () => {
  it('gives where it is pressed and hardly anywhere else', () => {
    const touch = untouched();
    press(touch, 0.5, -0.2);
    const pressed = shaped(vase, touch);
    expect(radiusAt(pressed, 0.5)).toBeLessThan(radiusAt(vase, 0.5) * 0.85);
    expect(radiusAt(pressed, 0.98)).toBeCloseTo(radiusAt(vase, 0.98), 2);
  });

  it('never tears the clay or lets it leave the wheel, however hard somebody pulls', () => {
    const touch = untouched();
    for (let turn = 0; turn < 200; turn++)
      press(touch, Math.random(), turn % 2 === 0 ? 3 : -3, turn % 3 ? 1 : -1);
    const wild = shaped(vase, touch);
    for (const radius of wild.radii) {
      expect(radius).toBeGreaterThanOrEqual(0.119);
      expect(radius).toBeLessThan(1.2);
    }
    expect(wild.height).toBeLessThan(vase.height * 1.23);
  });

  it('leaves the foot where it stands', () => {
    const touch = untouched();
    press(touch, 0, 0.5);
    expect(shaped(vase, touch).radii[0]).toBeCloseTo(vase.radii[0] ?? 0);
  });
});

describe('getRings', () => {
  it('has one ring for every result, on the wall and apart from each other', () => {
    for (const form of FORMS) {
      for (let count = 0; count <= 8; count++) {
        const rings = getRings(form.rings, count);
        expect(rings).toHaveLength(count);
        for (const ring of rings) {
          expect(ring).toBeGreaterThanOrEqual(form.rings[0] - 0.0001);
          expect(ring).toBeLessThanOrEqual(form.rings[1] + 0.0001);
        }
        rings.slice(1).forEach((ring, index) => expect((rings[index] ?? 0) - ring).toBeGreaterThan(0.03));
      }
    }
  });
});

describe('toRows', () => {
  it('measures the clay at the same number of heights all the way through', () => {
    const count = toRows(throwPot(0), { detail: 56 }).length;
    for (let at = 0; at <= THROWN; at += 0.25) {
      const rows = toRows(throwPot(at), { detail: 56 });
      expect(rows).toHaveLength(count);
      for (const { radius, y } of rows) expect(Number.isFinite(radius + y) && radius > 0).toBe(true);
    }
  });

  it('closes every form at the foot and inside', () => {
    FORMS.forEach((_, index) => {
      const rows = toRows(getForm(index).curve);
      expect(rows[0]?.radius).toBeLessThan(0.001);
      expect(rows.at(-1)?.radius).toBeLessThan(0.001);
    });
  });
});

describe('getForm', () => {
  it('has a form for any project, and never the same one twice in a row', () => {
    for (let index = 0; index < 20; index++) expect(getForm(index)).not.toBe(getForm(index + 1));
    expect(getForm(0).curve.radii).toHaveLength(STEPS + 1);
  });
});

describe('toInitials', () => {
  it('takes the words that count', () => {
    expect(toInitials('University of Delhi')).toBe('UD');
    expect(toInitials('indian institute')).toBe('II');
    expect(toInitials('Massachusetts Institute of Technology, Cambridge')).toBe('MIT');
    expect(toInitials('  ')).toBe('');
  });
});

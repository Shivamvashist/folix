import { NoColorSpace, RepeatWrapping, type Texture } from 'three';

import { createDice, paint } from '../three/paint';
import { CREASE, RIVETS, SCARS, SEAMS } from './scars';
import { CHIN, EYE_LINE, GRILLE_LINE, HOLLOW_LINE, type Line, OPENING_LINE, TOP } from './visage';

const [WIDE, HIGH] = [1024, 1408];
/** How much of the face the picture covers, from its middle to either side. */
export const HALF_FACE = 0.85;

type Pen = CanvasRenderingContext2D;

/** Every mark is laid on in thin coats, so that it has soft sides: a blur is not known everywhere. */
function drag(pen: Pen, line: Line, wide: number, colour: (strength: number) => string, coats = 4): void {
  for (let coat = 1; coat <= coats; coat++) {
    pen.lineWidth = (wide * coat) / coats;
    pen.strokeStyle = colour(1 / coats);
    pen.beginPath();
    line.forEach(([x, y], index) => (index === 0 ? pen.moveTo(x, y) : pen.lineTo(x, y)));
    pen.stroke();
  }
}

function dab(pen: Pen, x: number, y: number, size: number, from: string): void {
  const glow = pen.createRadialGradient(x, y, 0, x, y, size);
  glow.addColorStop(0, from);
  glow.addColorStop(1, 'rgb(0 0 0)');
  pen.fillStyle = glow;
  pen.beginPath();
  pen.arc(x, y, size, 0, Math.PI * 2);
  pen.fill();
}

/** A crack: never straight, deep in its middle and thin at both ends, with an edge that caught the light. */
function tear(pen: Pen, scar: Line, dice: () => number): void {
  const path = scar.flatMap(([x, y], index) => {
    const [nx, ny] = scar[index + 1] ?? [x, y];
    const parts = Math.ceil(Math.hypot(nx - x, ny - y) / 0.018);
    return Array.from({ length: Math.max(1, parts) }, (_, part) => {
      const share = part / Math.max(1, parts);
      const off = () => (part === 0 ? 0 : (dice() - 0.5) * 0.011);
      return [x + (nx - x) * share + off(), y + (ny - y) * share + off()] as const;
    });
  });
  for (let index = 1; index < path.length; index++) {
    const piece = path.slice(index - 1, index + 1);
    const deep = Math.sin((index / path.length) * Math.PI) ** 0.7;
    drag(pen, piece, 0.008 + 0.026 * deep, (it) => soil(it * 0.3), 3);
    const lip = piece.map(([x, y]) => [x + 0.003, y - 0.0035] as const);
    drag(pen, lip, 0.002 + 0.005 * deep, (it) => lift(it * 0.6), 2);
    drag(pen, piece, 0.0016 + 0.0062 * deep, (it) => cut(it * 0.95), 2);
  }
}

const cut = (strength: number) => `rgb(${Math.round(255 * strength)} 0 0)`;
const lift = (strength: number) => `rgb(0 ${Math.round(255 * strength)} 0)`;
const soil = (strength: number) => `rgb(0 0 ${Math.round(255 * strength)})`;

/** Small scratches and pits, everywhere and in no order. */
function scuff(pen: Pen, dice: () => number, many: number): void {
  for (let index = 0; index < 130 * many; index++) {
    const [x, y, angle] = [(dice() * 2 - 1) * 0.8, CHIN + dice() * 2.3, dice() * 3.2];
    const long = 0.012 + dice() ** 3 * 0.11;
    const to = [x + Math.cos(angle) * long, y + Math.sin(angle) * long] as const;
    drag(pen, [[x, y], to], 0.0028, () => cut(0.12 + dice() * 0.22), 1);
  }
  for (let index = 0; index < 240 * many; index++) {
    const [x, y] = [(dice() * 2 - 1) * 0.8, CHIN + dice() * 2.3];
    dab(pen, x, y, 0.004 + dice() ** 4 * 0.022, `rgb(${Math.round(40 + dice() * 90)} 0 70)`);
  }
}

/** Opens a picture of marks: black, and measured as the face is. Every mark adds to it. */
function open(pen: Pen): void {
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, WIDE, HIGH);
  const [across, up] = [WIDE / (HALF_FACE * 2), HIGH / (TOP - CHIN)];
  pen.setTransform(across, 0, 0, -up, WIDE / 2, TOP * up);
  pen.globalCompositeOperation = 'lighter';
  pen.lineJoin = pen.lineCap = 'round';
}

/** Marks for a large piece of iron, repeated over it: blows, scratches and dirt, and no seams. */
export function createScuffs(): Texture {
  const dice = createDice(211);
  const texture = paint(WIDE, HIGH, (pen) => {
    open(pen);
    for (let index = 0; index < 46; index++)
      dab(
        pen,
        (dice() * 2 - 1) * 0.6,
        CHIN + 0.2 + dice() * 1.9,
        0.05 + dice() * 0.15,
        soil(0.12 + dice() * 0.2),
      );
    for (let index = 0; index < 11; index++) {
      const [x, y, angle] = [(dice() * 2 - 1) * 0.6, CHIN + 0.25 + dice() * 1.8, dice() * 3.2];
      const long = 0.07 + dice() * 0.12;
      tear(
        pen,
        [
          [x, y],
          [x + Math.cos(angle) * long, y + Math.sin(angle) * long],
        ],
        dice,
      );
    }
    scuff(pen, dice, 1.3);
  });
  texture.colorSpace = NoColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

/**
 * What is engraved and beaten into the mask: red is how deep it is cut, green how far it is raised,
 * and blue where dirt and rust sit. The picture lies on the face as seen from the front.
 */
export function createEtching(): Texture {
  const dice = createDice(97);
  const texture = paint(WIDE, HIGH, (pen) => {
    open(pen);
    // Rust and soot gather where water runs and where nobody rubs.
    for (let index = 0; index < 90; index++) {
      const [x, y] = [(dice() * 2 - 1) * 0.75, CHIN + dice() * 2.2];
      dab(pen, x, y, 0.03 + dice() * 0.14, soil(0.1 + dice() * 0.18));
    }
    for (const side of [-1, 1]) {
      const turn = (line: Line): Line => line.map(([x, y]) => [x * side, y] as const);
      // It is always dark where the iron is cut away.
      for (const line of [HOLLOW_LINE, OPENING_LINE]) {
        pen.fillStyle = soil(0.95);
        pen.beginPath();
        for (const [x, y] of turn(line)) pen.lineTo(x, y);
        pen.fill();
      }
      pen.fillStyle = lift(0.5);
      pen.beginPath();
      for (const [x, y] of turn(GRILLE_LINE)) pen.lineTo(x, y);
      pen.fill();
      for (const { line, wide } of SEAMS) {
        drag(pen, turn(line), wide * 6, (it) => soil(it * 0.42), 6);
        drag(pen, turn(line), wide * 2.1, (it) => lift(it * 0.4), 4);
        drag(pen, turn(line), wide, (it) => cut(it * 1.4), 4);
      }
      drag(pen, turn([...EYE_LINE.slice(4), ...EYE_LINE.slice(0, 1)]), 0.06, (it) => soil(it * 0.4), 6);
      for (const [x, y] of RIVETS) {
        const at = x * side;
        dab(pen, at, y, 0.045, soil(0.55));
        pen.lineWidth = 0.007;
        pen.strokeStyle = cut(0.8);
        pen.beginPath();
        pen.arc(at, y, 0.0165, 0, Math.PI * 2);
        pen.stroke();
        dab(pen, at, y, 0.0145, lift(1));
        // What has run down from it since.
        for (let drop = 0; drop < 5; drop++)
          dab(pen, at + (dice() - 0.5) * 0.012, y - 0.03 - drop * 0.02, 0.02 - drop * 0.002, soil(0.2));
      }
    }
    drag(pen, CREASE, 0.05, (it) => soil(it * 0.6), 5);
    drag(pen, CREASE, 0.014, (it) => cut(it * 1.3), 4);

    for (const scar of SCARS) {
      tear(pen, scar, dice);
    }
    scuff(pen, dice, 1);
  });
  texture.colorSpace = NoColorSpace;
  return texture;
}

/** The koi: how they swim and how they are drawn. Plain functions, no React and no DOM. */

export type Point = { x: number; y: number };

export type Koi = {
  /** Head first, tail last. */
  spine: Point[];
  heading: number;
  size: number;
  /** Where in its tail beat it is. */
  beat: number;
  /** Which of the coats below it wears. */
  coat: number;
  /** A slow private rhythm, so no two wander alike. */
  mood: number;
  /** Seconds of calm left after a meal, when it ignores the pointer. */
  full: number;
};

export type Crumb = Point & { age: number };

const JOINTS = 11;
/** Half the width of the body at each joint, before scaling. */
const GIRTH = [3.2, 6.4, 8.2, 8.8, 8.4, 7.4, 6, 4.6, 3.2, 2.1, 1.2];
const CRUISE = 24;
const HURRY = 105;
/** How fast it can turn, in radians a second. Slow, or it would swim in rings. */
const TURN = 0.75;
/** The most a body can bend at one joint. Without it a tight turn folds the fish in half. */
const MAX_BEND = 0.24;
const EAT_WITHIN = 12;
/** A koi keeps this far from a pointer it is curious about. */
const POLITE = 70;

/** The same shoal every time, so nothing depends on chance: spots are fractions of the pond. */
export function createShoal(width: number, height: number): Koi[] {
  const count = width < 560 ? 4 : 7;
  return Array.from({ length: count }, (_, index) => {
    const at = (index * 0.381966 + 0.16) % 1;
    // They start towards the banks, clear of the name in the middle.
    const x = width * (at < 0.5 ? 0.04 + at * 0.5 : 0.71 + (at - 0.5) * 0.5);
    const y = height * (0.14 + 0.72 * ((index * 0.618034 + 0.3) % 1));
    const heading = index * 2.4;
    const size = 1.05 + ((index * 5) % 4) * 0.2;
    return {
      spine: Array.from({ length: JOINTS }, (_joint, joint) => ({
        x: x - Math.cos(heading) * joint * 6.4 * size,
        y: y - Math.sin(heading) * joint * 6.4 * size,
      })),
      heading,
      size,
      beat: index * 1.7,
      coat: index % 4,
      mood: index * 13.1,
      full: 0,
    };
  });
}

function turnTowards(from: number, to: number, most: number): number {
  const gap = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + Math.max(-most, Math.min(most, gap));
}

type Pond = { width: number; height: number; crumbs: Crumb[]; guest: Point | null };

/** Moves one koi forward by `seconds`. Returns the crumb it ate, if any. */
export function swim(koi: Koi, pond: Pond, seconds: number): Crumb | null {
  const head = koi.spine[0];
  if (!head) return null;
  koi.mood += seconds;
  koi.full = Math.max(0, koi.full - seconds);

  let speed = CRUISE * (0.85 + 0.25 * Math.sin(koi.mood * 0.6));
  let aim = koi.heading + Math.sin(koi.mood * 0.31) * 0.6 + Math.sin(koi.mood * 0.13 + 2) * 0.6;
  let agility = TURN * 0.4;

  let meal: Crumb | null = null;
  let nearest = Infinity;
  for (const crumb of pond.crumbs) {
    const far = Math.hypot(crumb.x - head.x, crumb.y - head.y);
    if (far < nearest) [nearest, meal] = [far, crumb];
  }

  const margin = 70;
  const isOut =
    head.x < -margin || head.y < -margin || head.x > pond.width + margin || head.y > pond.height + margin;

  if (meal) {
    aim = Math.atan2(meal.y - head.y, meal.x - head.x);
    speed = Math.min(HURRY, 50 + nearest * 0.4);
    agility = TURN * 3.6;
  } else if (isOut) {
    aim = Math.atan2(pond.height / 2 - head.y, pond.width / 2 - head.x);
    agility = TURN;
  } else if (pond.guest && koi.full === 0) {
    const far = Math.hypot(pond.guest.x - head.x, pond.guest.y - head.y);
    if (far < 300) {
      const towards = Math.atan2(pond.guest.y - head.y, pond.guest.x - head.x);
      // Comes close, then circles.
      aim = far > POLITE ? towards : towards + Math.PI / 2;
      speed = CRUISE * 1.35;
      agility = TURN * 1.2;
    }
  }

  koi.heading = turnTowards(koi.heading, aim, agility * seconds);
  koi.beat += seconds * (2.2 + speed * 0.075);
  const sway = Math.sin(koi.beat) * 0.22;
  head.x += Math.cos(koi.heading + sway) * speed * seconds;
  head.y += Math.sin(koi.heading + sway) * speed * seconds;

  const link = 6.4 * koi.size;
  let ahead = koi.heading + sway;
  for (let joint = 1; joint < koi.spine.length; joint++) {
    const lead = koi.spine[joint - 1];
    const next = koi.spine[joint];
    if (!lead || !next) continue;
    const pull = Math.atan2(lead.y - next.y, lead.x - next.x);
    const angle: number = turnTowards(ahead, pull, MAX_BEND);
    ahead = angle;
    next.x = lead.x - Math.cos(angle) * link;
    next.y = lead.y - Math.sin(angle) * link;
  }

  if (meal && nearest < EAT_WITHIN) {
    koi.full = 4;
    return meal;
  }
  return null;
}

/** The outline of the body: up one side of the spine and down the other. */
function traceBody(context: CanvasRenderingContext2D, koi: Koi) {
  const left: Point[] = [];
  const right: Point[] = [];
  koi.spine.forEach((point, joint) => {
    const before = koi.spine[Math.max(0, joint - 1)] ?? point;
    const after = koi.spine[Math.min(koi.spine.length - 1, joint + 1)] ?? point;
    const angle = Math.atan2(before.y - after.y, before.x - after.x);
    const half = (GIRTH[joint] ?? 1) * koi.size;
    left.push({ x: point.x + Math.sin(angle) * half, y: point.y - Math.cos(angle) * half });
    right.unshift({ x: point.x - Math.sin(angle) * half, y: point.y + Math.cos(angle) * half });
  });
  const nose = {
    x: (koi.spine[0]?.x ?? 0) + Math.cos(koi.heading) * 5 * koi.size,
    y: (koi.spine[0]?.y ?? 0) + Math.sin(koi.heading) * 5 * koi.size,
  };
  const outline = [nose, ...left, ...right];
  context.beginPath();
  outline.forEach((point, index) => {
    const next = outline[(index + 1) % outline.length] ?? point;
    const middle = { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 };
    if (index === 0) context.moveTo(middle.x, middle.y);
    else context.quadraticCurveTo(point.x, point.y, middle.x, middle.y);
  });
  context.closePath();
}

function traceFins(context: CanvasRenderingContext2D, koi: Koi) {
  const shoulder = koi.spine[2];
  const tail = koi.spine[koi.spine.length - 1];
  const wrist = koi.spine[koi.spine.length - 3];
  if (!shoulder || !tail || !wrist) return;
  const flap = Math.sin(koi.beat * 0.5) * 0.16;
  context.beginPath();
  for (const side of [-1, 1]) {
    const angle = koi.heading + side * (2.1 + flap);
    const x = shoulder.x + Math.cos(angle) * 11 * koi.size;
    const y = shoulder.y + Math.sin(angle) * 11 * koi.size;
    context.moveTo(x, y);
    context.ellipse(x, y, 8.5 * koi.size, 3.6 * koi.size, angle, 0, Math.PI * 2);
  }
  const back = Math.atan2(tail.y - wrist.y, tail.x - wrist.x);
  for (const side of [-1, 1]) {
    const angle = back + side * 0.36 + Math.sin(koi.beat - 1) * 0.24;
    const x = tail.x + Math.cos(angle) * 9 * koi.size;
    const y = tail.y + Math.sin(angle) * 9 * koi.size;
    context.moveTo(x, y);
    context.ellipse(x, y, 11 * koi.size, 3.4 * koi.size, angle, 0, Math.PI * 2);
  }
}

/** Accent patches along the back, one list per coat. Each is a joint and a radius. */
const COATS: readonly (readonly (readonly [joint: number, radius: number])[])[] = [
  [
    [1, 7],
    [5, 8],
  ],
  [
    [0, 30],
    [4, 30],
    [8, 30],
  ],
  [[3, 9]],
  [
    [2, 6],
    [6, 7],
    [9, 4],
  ],
];

export function drawKoi(context: CanvasRenderingContext2D, koi: Koi, accent: string) {
  // The shadow on the pond floor, well below: this is where the depth comes from.
  context.save();
  context.translate(20, 34);
  context.fillStyle = 'oklch(0.42 0.06 210 / 0.13)';
  traceBody(context, koi);
  context.fill();
  traceFins(context, koi);
  context.fill();
  context.restore();

  context.fillStyle = koi.coat === 1 ? accent : 'oklch(0.99 0.006 90)';
  context.globalAlpha = 0.55;
  traceFins(context, koi);
  context.fill();
  context.globalAlpha = 1;
  context.fillStyle = 'oklch(0.985 0.008 90)';
  traceBody(context, koi);
  context.fill();

  context.save();
  traceBody(context, koi);
  context.clip();
  context.fillStyle = accent;
  for (const [joint, radius] of COATS[koi.coat] ?? []) {
    const at = koi.spine[joint];
    if (!at) continue;
    context.beginPath();
    context.arc(at.x + 1.5, at.y, radius * koi.size, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  const head = koi.spine[0];
  if (!head) return;
  context.fillStyle = 'oklch(0.25 0.04 215)';
  for (const side of [-1, 1]) {
    context.beginPath();
    context.arc(
      head.x + Math.cos(koi.heading + side * 2.05) * 3.9 * koi.size,
      head.y + Math.sin(koi.heading + side * 2.05) * 3.9 * koi.size,
      0.95 * koi.size,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
}

import { getDegreesPerYear, getLayout, getRadius, type Layout, MIDYEAR, type Sky } from './sky-data';
import { seeded } from './style';

const STARS = 260;
/** How far every star has moved while the shutter was open, in degrees. Points while reading. */
const EXPOSED = 26;
const POINT = 0.12;
const OPENING_MS = 2600;
const RAD = Math.PI / 180;
const STARLIGHT = 'oklch(0.94 0.012 85)';
/** Stars are not all one colour: most are white, some warm, some cold. */
const TINTS = [STARLIGHT, STARLIGHT, 'oklch(0.88 0.05 70)', 'oklch(0.88 0.045 245)'] as const;

type Options = {
  canvas: HTMLCanvasElement;
  sky: Sky | null;
  accent: string;
  /** Draw only finished pictures: in the editor, and for people who asked for less motion. */
  isCalm: boolean;
  onYear: (year: number) => void;
  /** After every drawing: where the pole is, and how far the reader has moved away from it. */
  onDraw: (layout: Layout, away: number) => void;
};

export type SkyView = {
  resize: () => void;
  /** How far the page has been read past the opening, 0 to 1, and how far it has scrolled. */
  move: (away: number, scrolled: number) => void;
  turnTo: (year: number) => void;
  /** Turn along with a hand, by degrees. Let go with `release`. */
  drag: (degrees: number) => void;
  release: () => void;
  light: (targetIds: readonly string[] | null) => void;
  /** The trail under a point of the canvas. */
  find: (x: number, y: number) => string | null;
  getPole: () => { x: number; y: number };
  dispose: () => void;
};

/**
 * Draws the sky: background stars, one trail per role and project, and the pole star that stands
 * still. Stars smear while the sky turns, as they do on film, and settle when it rests. Draws
 * only while something moves.
 */
export function createSkyView({ canvas, sky, accent, isCalm, onYear, onDraw }: Options): SkyView | null {
  const context = canvas.getContext('2d');
  if (!context) return null;
  const pen: CanvasRenderingContext2D = context;
  const perYear = sky ? getDegreesPerYear(sky) : 30;
  const latest = (sky?.last ?? 0) + MIDYEAR;
  const earliest = (sky?.first ?? -4) + MIDYEAR;
  const stars = scatter();
  const lit = new Map<string, number>();
  let chosen: ReadonlySet<string> = new Set();

  let [width, height] = [0, 0];
  let [away, scrolled] = [0, 0];
  let year = isCalm ? latest : earliest;
  let speed = 0;
  let target = latest;
  let streak = 0;
  let openedAt: number | null = isCalm ? 0 : null;
  let isOpen = isCalm;
  /** How long the shutter has been open, 0 to 1: the opening draws every trail out of a point. */
  let exposure = isCalm ? 1 : 0;
  let isHeld = false;
  let frame = 0;
  let last = 0;
  let told: number | null = null;

  function step(now: number) {
    const seconds = Math.min(0.04, last === 0 ? 0.016 : (now - last) / 1000);
    last = now;
    const before = year;
    if (!isOpen) {
      openedAt ??= now;
      const at = Math.min(1, (now - openedAt) / OPENING_MS);
      year = earliest + (latest - earliest) * (at < 0.5 ? 4 * at ** 3 : 1 - (-2 * at + 2) ** 3 / 2);
      exposure = 1 - (1 - at) ** 2;
      isOpen = at === 1;
    } else if (isCalm) {
      year = target;
    } else if (!isHeld) {
      speed += ((target - year) * 58 - speed * 15) * seconds;
      year += speed * seconds;
    }
    const turned = Math.abs(year - before) * perYear;
    const wanted = isCalm ? 0 : Math.min(16, (turned / seconds) * 0.11);
    streak += (wanted - streak) * Math.min(1, seconds * 9);

    let isFading = false;
    for (const { targetId } of sky?.trails ?? []) {
      const goal = chosen.has(targetId) ? 1 : 0;
      const at = lit.get(targetId) ?? 0;
      const next = isCalm || Math.abs(goal - at) < 0.01 ? goal : at + (goal - at) * Math.min(1, seconds * 12);
      lit.set(targetId, next);
      isFading ||= next !== goal;
    }
    draw();
    const isMoving = !isOpen || isHeld || Math.abs(target - year) > 0.002 || Math.abs(speed) > 0.01;
    if (!isMoving) [year, speed] = [target, 0];
    frame = isMoving || isFading || streak > 0.05 ? requestAnimationFrame(step) : 0;
    if (frame === 0) last = 0;
  }

  function wake() {
    if (frame === 0 && width > 0) frame = requestAnimationFrame(step);
  }

  function draw() {
    const layout = getLayout(width, height, away);
    const { poleX, poleY } = layout;
    const density = canvas.width / width;
    pen.setTransform(density, 0, 0, density, 0, 0);
    pen.clearRect(0, 0, width, height);
    pen.lineCap = 'round';
    const turn = -year * perYear - scrolled * 0.012;
    // Going from the opening to the text closes the shutter: long trails draw in to points.
    const length = POINT + (EXPOSED - POINT) * exposure * (1 - away) ** 2 + streak;
    const reach = Math.hypot(Math.max(poleX, width - poleX), Math.max(poleY, height - poleY));
    for (const star of stars) {
      const head = (star.angle + turn) * RAD;
      const tail = head - length * star.share * RAD;
      pen.globalAlpha = star.alpha;
      pen.strokeStyle = star.tint;
      pen.lineWidth = star.size;
      pen.beginPath();
      pen.arc(poleX, poleY, star.distance * reach + 8, tail, head);
      pen.stroke();
    }
    drawTrails(layout);
    pen.globalAlpha = 1;
    pen.fillStyle = accent;
    pen.beginPath();
    pen.arc(poleX, poleY, 3.5, 0, Math.PI * 2);
    pen.fill();
    onDraw(layout, away);
    const read = Math.floor(year);
    if (sky && read !== told) onYear((told = Math.min(sky.last, Math.max(sky.first, read))));
  }

  function drawTrails(layout: Layout) {
    if (!sky) return;
    const isChoosing = chosen.size > 0;
    sky.trails.forEach((trail, index) => {
      const until = isOpen ? trail.end : Math.min(trail.end, year);
      if (until <= trail.start) return;
      const radius = getRadius(layout, index, sky.trails.length);
      const from = toAngle(trail.start);
      const to = toAngle(until);
      const glow = lit.get(trail.targetId) ?? 0;
      const isNow = trail.start <= year && year <= trail.end;
      const rest = (isNow ? 0.95 : 0.55) * layout.strength * (isChoosing ? 0.6 : 1);
      pen.strokeStyle = STARLIGHT;
      pen.globalAlpha = rest * (1 - glow);
      pen.lineWidth = 1.25;
      pen.beginPath();
      pen.arc(layout.poleX, layout.poleY, radius, from, to);
      pen.stroke();
      if (glow > 0) {
        pen.strokeStyle = accent;
        pen.globalAlpha = glow * Math.min(1, layout.strength + 0.35);
        pen.lineWidth = 1.25 + glow * 0.9;
        pen.stroke();
      }
      // The star itself, at the head of its trail.
      pen.globalAlpha = Math.max(rest, glow);
      pen.fillStyle = glow > 0.5 ? accent : STARLIGHT;
      pen.beginPath();
      pen.arc(
        layout.poleX + Math.cos(to) * radius,
        layout.poleY + Math.sin(to) * radius,
        2 + glow,
        0,
        Math.PI * 2,
      );
      pen.fill();
    });
  }

  /** Straight up is the year being read. The past lies to the left of it. */
  const toAngle = (time: number) => ((time - year) * perYear - 90) * RAD;

  return {
    resize() {
      const density = Math.min(2, window.devicePixelRatio || 1);
      [width, height] = [canvas.clientWidth, canvas.clientHeight];
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      if (width === 0) return;
      if (isOpen) draw();
      wake();
    },
    move(nextAway, nextScrolled) {
      if (nextAway === away && nextScrolled === scrolled) return;
      streak = isCalm ? 0 : Math.min(5, streak + Math.abs(nextScrolled - scrolled) * 0.012);
      [away, scrolled] = [nextAway, isCalm ? 0 : nextScrolled];
      wake();
    },
    turnTo(next) {
      target = next + MIDYEAR;
      isHeld = false;
      wake();
    },
    drag(degrees) {
      isOpen = true;
      exposure = 1;
      isHeld = true;
      const next = year - degrees / perYear;
      // Past either end it follows the hand less and less.
      const isPast = next > latest || next < earliest;
      year = isPast ? year - (degrees / perYear) * 0.25 : next;
      target = year;
      speed = 0;
      wake();
    },
    release() {
      if (!isHeld) return;
      isHeld = false;
      target = Math.min(latest, Math.max(earliest, Math.round(year - MIDYEAR) + MIDYEAR));
      wake();
    },
    light(targetIds) {
      chosen = new Set(targetIds ?? []);
      wake();
    },
    find(x, y) {
      if (!sky || !isOpen) return null;
      const layout = getLayout(width, height, away);
      const distance = Math.hypot(x - layout.poleX, y - layout.poleY);
      const turned = (Math.atan2(y - layout.poleY, x - layout.poleX) / RAD + 90 + 540) % 360;
      let best: { id: string; off: number } | null = null;
      sky.trails.forEach((trail, index) => {
        const off = Math.abs(getRadius(layout, index, sky.trails.length) - distance);
        // The same place on the ring, one turn earlier or later.
        const isOn = [-360, 0, 360].some((round) => {
          const time = year + (turned - 180 + round) / perYear;
          return time >= trail.start - 0.1 && time <= trail.end + 0.1;
        });
        if (isOn && off < 12 && off < (best?.off ?? Infinity)) best = { id: trail.targetId, off };
      });
      return (best as { id: string } | null)?.id ?? null;
    },
    getPole() {
      const { poleX, poleY } = getLayout(width, height, away);
      return { x: poleX, y: poleY };
    },
    dispose() {
      cancelAnimationFrame(frame);
    },
  };
}

/** Stars spread evenly over the sky, more of them faint than bright. The same ones every time. */
function scatter() {
  const random = seeded(11);
  return Array.from({ length: STARS }, () => {
    const brightness = random() ** 3;
    return {
      distance: Math.sqrt(random()),
      /** Clouds pass, so no two trails are quite as long. */
      share: 0.45 + random() * 0.9,
      angle: random() * 360,
      alpha: 0.1 + brightness * 0.42,
      size: 0.8 + brightness * 0.6,
      tint: TINTS[Math.floor(random() * TINTS.length)] ?? STARLIGHT,
    };
  });
}

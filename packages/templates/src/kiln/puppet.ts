/** What the hand does: nothing, offers to turn, turns, comes near the clay, or shapes it. */
export type Mood = 'away' | 'turn' | 'grip' | 'near' | 'press';

/** The strip of pictures runs from an open hand to a fist. Made by `tooling/avatars/hand.py`. */
export const HAND_STRIP = '/images/hand.webp';
export const HAND_FRAMES = 8;
/** Where in its picture the hand takes hold of things, as a share of its size. */
export const HAND_HOLD = { x: 0.52, y: 0.36 };

/** How far the fingers are folded, 0 to 1. */
const FOLD: Record<Mood, number> = { away: 0.05, turn: 0.1, grip: 0.92, near: 0.3, press: 0.52 };
/** On the clay the fingers lie sideways, and point at the pot. */
const SIDEWAYS = 68;

type Step = { x: number; y: number; mood: Mood; ms: number };

/**
 * Moves the small hand that stands in for the pointer over a pot. It leans into a turn, folds its
 * fingers when it takes hold, and trembles with the wheel while it shapes the clay.
 */
export class Puppet {
  private readonly at = { x: 0, y: 0 };
  private readonly to = { x: 0, y: 0 };
  private mood: Mood = 'away';
  private fold = 0;
  private seen = 0;
  private lean = 0;
  private squeeze = 0;
  /** From -1, left of the pot, to 1, right of it. Only on the wheel. */
  private side = 1;
  private aimed = 1;
  private sideways = 0;
  private pace = 26;
  private frame = 0;
  private last = 0;
  private time = 0;
  private show = 0;

  constructor(
    private readonly hand: HTMLElement,
    private readonly isCalm: () => boolean,
  ) {}

  /** The pointer is here now, in pixels from the corner of the stage. */
  go(x: number, y: number, mood: Mood, side = 0): void {
    this.show += 1;
    this.pace = 26;
    this.move(x, y, mood, side);
  }

  leave(): void {
    this.show += 1;
    this.mood = 'away';
    this.wake();
  }

  /** Shows by itself what can be done here, until somebody does it. `act` hears where the hand is. */
  async demonstrate(steps: readonly Step[], side: number, act?: (step: Step | null) => void): Promise<void> {
    if (this.isCalm() || this.mood !== 'away') return;
    this.show += 1;
    const own = this.show;
    this.pace = 4.2;
    for (const step of steps) {
      // Somebody took over. Whatever they hold now is theirs, so nothing is let go for them.
      if (own !== this.show) return;
      this.move(step.x, step.y, step.mood, side);
      act?.(step);
      await new Promise((resolve) => setTimeout(resolve, step.ms));
    }
    if (own !== this.show) return;
    act?.(null);
    this.leave();
  }

  stop(): void {
    this.show += 1;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private move(x: number, y: number, mood: Mood, side: number): void {
    // It comes up where the pointer is, and does not fly in from the last place.
    if (this.seen < 0.02) {
      Object.assign(this.at, { x, y });
      if (side !== 0) this.side = side;
    }
    Object.assign(this.to, { x, y });
    this.mood = mood;
    this.sideways = side === 0 ? 0 : 1;
    if (side !== 0) this.aimed = side;
    this.wake();
  }

  private wake(): void {
    if (this.frame !== 0) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.step);
  }

  private readonly step = (now: number) => {
    const seconds = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += seconds;
    const isCalm = this.isCalm();
    const near = (pace: number) => (isCalm ? 1 : 1 - Math.exp(-seconds * pace));
    const [dx, dy] = [(this.to.x - this.at.x) * near(this.pace), (this.to.y - this.at.y) * near(this.pace)];
    this.at.x += dx;
    this.at.y += dy;
    const isShown = this.mood !== 'away';
    this.seen += (Number(isShown) - this.seen) * near(isShown ? 14 : 9);
    const speed = seconds > 0 ? dx / seconds : 0;
    this.lean += (Math.max(-24, Math.min(24, speed * 0.035)) - this.lean) * near(10);
    this.side += (this.aimed - this.side) * near(12);
    // Pushing in folds the fingers further than pulling out.
    this.squeeze += (Math.max(-1, Math.min(1, (-speed * this.aimed) / 260)) - this.squeeze) * near(9);
    this.fold += (this.readFold(isCalm) - this.fold) * near(16);
    this.draw(isCalm);
    this.frame = isShown || this.seen > 0.01 ? requestAnimationFrame(this.step) : 0;
  };

  private readFold(isCalm: boolean): number {
    const fold = FOLD[this.mood];
    if (isCalm || this.mood !== 'press') return fold;
    return fold + this.squeeze * 0.24 + Math.sin(this.time * 5.2) * 0.07;
  }

  private draw(isCalm: boolean): void {
    const { hand, mood, time } = this;
    const live = isCalm ? 0 : 1;
    // An open hand sways from side to side, as if it had the pot in it already.
    const sway = mood === 'turn' ? Math.sin(time * 3.4) * live : 0;
    const shake = mood === 'press' ? live : 0;
    const x = this.at.x + sway * 5 + Math.sin(time * 41) * shake * 0.7;
    const y = this.at.y + Math.sin(time * 33) * shake * 1.1;
    const flat = this.sideways;
    const turn = flat
      ? -this.side * SIDEWAYS + Math.sin(time * 5.2) * 3 * shake
      : sway * 9 + this.lean * live;
    const mirror = flat && this.side > 0 ? -1 : 1;
    const size = (0.82 + this.seen * 0.18) * (mood === 'grip' || mood === 'press' ? 0.95 : 1);
    const frame = Math.round(Math.min(1, Math.max(0, this.fold)) * (HAND_FRAMES - 1));
    hand.style.opacity = this.seen.toFixed(3);
    hand.style.backgroundPositionX = `${(frame / (HAND_FRAMES - 1)) * 100}%`;
    hand.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${-HAND_HOLD.x * 100}%, ${-HAND_HOLD.y * 100}%) rotate(${turn.toFixed(2)}deg) scale(${(size * mirror).toFixed(3)}, ${size.toFixed(3)})`;
  }
}

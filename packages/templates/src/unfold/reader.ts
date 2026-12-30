import type { Book, Piece } from './book';

export type Reading = {
  /** Where the page is, in leaves turned. */
  target: number;
  night: number;
  /** Everything at once, with nothing in between: reduced motion, the editor and small previews. */
  isStill: boolean;
};

type ReaderOptions = {
  book: Book;
  canvas: HTMLCanvasElement;
  read: () => Reading;
  /** Where the last book was left, when this one takes its place. */
  from: number | null;
  /** Shows a spread without three dimensions, where the browser has none. */
  drawFlat: (spread: number) => void;
};

/** Leaves turned in a second at most, and while the book opens by itself. */
const FASTEST = 7;
const OPENING_PACE = 0.72;
/** How long the cover is there to read before the book opens, in seconds. */
const COVER_TIME = 0.55;
const MOST_LEAN = 0.32;
/** How far a hand can turn the book, in radians. */
const MOST_AROUND = 0.62;

/** Moves a book in time: turns its leaves after the page, and lets cards and the view spring back. */
export class Reader {
  private readonly options: ReaderOptions;
  private flat = -1;
  private frame = 0;
  private last = 0;
  private wait = COVER_TIME;
  private night: number;
  private around = 0;
  private touched: Piece | null = null;
  /** Where a hand or the pointer wants the view. */
  private lean = 0;
  progress: number;

  constructor(options: ReaderOptions) {
    this.options = options;
    const { target, night, isStill } = options.read();
    this.night = night;
    // Somebody who arrives further down, or by a link to a section, does not wait for the cover.
    this.progress = options.from ?? (isStill || target > 1 ? target : 0);
  }

  /** Something changed: keep drawing until everything is at rest again. */
  wake = () => {
    if (this.frame !== 0) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.step);
  };

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  /** Turns the view, from -1 to 1. Only a hand that drags turns it when nothing is to move by itself. */
  look(share: number, isDragged = false) {
    if (!isDragged && share !== 0 && this.options.read().isStill) return;
    this.lean = Math.max(-1, Math.min(1, share)) * MOST_AROUND;
    this.wake();
  }

  /** Taps the card at a point of the picture. False when there is none. */
  poke(x: number, y: number): boolean {
    const piece = this.options.book.find(x, y);
    if (!piece || this.options.read().isStill) return false;
    piece.speed += 3.4 * -piece.card.lean;
    this.wake();
    return true;
  }

  /** The pointer passes over a card, which gives a little, once each time. */
  brush(x: number, y: number) {
    const piece = this.options.book.find(x, y);
    if (piece && piece !== this.touched && !this.options.read().isStill) {
      piece.speed += 1.1 * -piece.card.lean;
      this.wake();
    }
    this.touched = piece;
  }

  /** Draws the book as it is now. `isNew` when the canvas was emptied, as it is by a new size. */
  show(isNew = false) {
    const { book, canvas, drawFlat } = this.options;
    book.set({ progress: this.progress, around: this.around, night: this.night });
    if (book.draw(canvas)) return;
    const spread = Math.max(0, Math.round(this.progress) - 1);
    if (isNew || spread !== this.flat) drawFlat(spread);
    this.flat = spread;
  }

  private step = (now: number) => {
    const time = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const isMoving = this.advance(time);
    this.show();
    this.frame = isMoving ? requestAnimationFrame(this.step) : 0;
  };

  private advance(time: number): boolean {
    const { target, night, isStill } = this.options.read();
    if (isStill) {
      this.progress = Math.max(1, Math.round(target));
      this.night = night;
      this.around = this.lean;
      return false;
    }
    if (this.progress === 0 && this.wait > 0) {
      this.wait -= time;
      return true;
    }
    const pace = this.progress < 1 && target <= 1 ? OPENING_PACE : FASTEST;
    const wanted = (target - this.progress) * (1 - Math.exp(-time * 9));
    const isOpening = pace === OPENING_PACE;
    const step = isOpening ? pace * time : Math.max(-pace * time, Math.min(pace * time, wanted));
    this.progress = isOpening ? Math.min(target, this.progress + step) : this.progress + step;
    if (Math.abs(target - this.progress) < 0.0008) this.progress = target;

    this.night = settle(this.night, night, time * 7, 0.004);
    this.around = settle(this.around, this.lean, time * 6, 0.0006);

    let isSwinging = false;
    for (const piece of this.options.book.pieces()) {
      if (piece.speed === 0 && piece.lean === 0) continue;
      piece.speed += (-piece.lean * 130 - piece.speed * 5.5) * time;
      piece.lean = Math.max(-MOST_LEAN, Math.min(MOST_LEAN, piece.lean + piece.speed * time));
      if (Math.abs(piece.speed) < 0.012 && Math.abs(piece.lean) < 0.0015) piece.speed = piece.lean = 0;
      else isSwinging = true;
    }
    return isSwinging || this.progress !== target || this.night !== night || this.around !== this.lean;
  }
}

function settle(value: number, target: number, rate: number, near: number): number {
  const next = value + (target - value) * (1 - Math.exp(-rate));
  return Math.abs(target - next) < near ? target : next;
}

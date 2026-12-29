import { type Rgb, weave, type Weave } from './loom';
import type { Lit } from './patterns';
import { createPress, type Press } from './press';
import { type Stroke, takePointer } from './take-pointer';

/** The cloth measured in threads. `pitch` is the width of one thread in CSS pixels. */
export type Threads = { columns: number; rows: number; pitch: number };
/** Makes the weave to show, with one stripe brought forward if asked. */
type Look = (lit?: Lit) => Weave;

export type ClothOptions = {
  canvas: HTMLCanvasElement;
  /** Thread width in CSS pixels, or how to work it out each time the cloth is measured. */
  pitch: number | (() => number);
  /** Seconds to weave a new cloth. 0 shows it finished. */
  seconds: number;
  /** Seconds to wait before the first one. */
  delay?: number | undefined;
  /** Size of the teeth cut along the edges, in CSS pixels. */
  pinked?: number | undefined;
  drape?: number | undefined;
  /** Where a hand can press the cloth. Leave out for cloth that does not move. */
  host?: HTMLElement | undefined;
  /** Draws a shape to weave in, one pixel per thread. */
  trace?: ((threads: Threads) => HTMLCanvasElement | null) | undefined;
  figureInk?: Rgb | undefined;
  /** Called when the cloth can only be shown in flat colour, without its shape. */
  onPlain?: (() => void) | undefined;
};

export type ClothView = {
  /** Shows a cloth. A new key is woven over the old one, row by row. */
  show: (key: string, look: Look) => void;
  light: (stripe: number | null) => void;
  retrace: () => void;
  destroy: () => void;
};

/** Rows of bare warp ahead of the weaving. */
const BARE_ROWS = 14;
/** Big screens at double density would cost too much memory: past this, threads get coarser. */
const MAX_PIXELS = 4_200_000;
/** Threads are never thinner than this on the screen. */
const FINEST = 2;
/** Below this they cannot be drawn one by one: the cloth is woven larger and shrunk instead. */
const LOST = 1.5;
const LIGHT_SECONDS = 0.18;
/** A frame that takes longer than this, in seconds, is late. */
const LATE = 0.09;
const LATE_FRAMES = 4;
/** Brushed nap fades too slowly to see each step: while nothing else moves, draw this often. */
const FADING_MS = 80;

/** Set once a computer cannot keep up: from then on every cloth is simply shown finished. */
let isSlow = false;

const ease = (at: number) => (at < 0.5 ? 2 * at * at : 1 - (2 - 2 * at) ** 2 / 2);

/**
 * One canvas of cloth: measures it, weaves it in when it is first seen, lets a pointer push the
 * threads, and does nothing at all while it is off the screen or lying still.
 */
export function createClothView(options: ClothOptions): ClothView {
  const { canvas, host, trace, seconds, drape, figureInk } = options;
  const context = canvas.getContext('2d');
  let look: Look | null = null;
  let shownKey = '';
  let [width, height, pitch, density] = [0, 0, 1, 1];
  let measured = '';
  let figure: HTMLCanvasElement | null = null;
  let press: Press | null = null;
  /** What was on the loom before, while a new cloth is woven over it. */
  let previous: HTMLCanvasElement | null = null;
  let woven = seconds > 0 ? 0 : 1;
  let wait = options.delay ?? 0;
  let lit: Lit = { stripe: -1, amount: 0 };
  let litGoal = 0;
  let isSeen = false;
  let [frame, last, late, painted, resizing] = [0, 0, 0, 0, 0];

  /**
   * Weaves for the pixels that will really be seen: in a preview, which is a page shown smaller,
   * shrinking finished cloth would make its threads shimmer. Says whether anything changed: on
   * a phone the window also resizes each time the address bar slides away.
   */
  function measure(): boolean {
    const [cssWidth, cssHeight] = [canvas.offsetWidth, canvas.offsetHeight];
    if (cssWidth === 0 || cssHeight === 0) return false;
    const shown = canvas.getBoundingClientRect().width / cssWidth || 1;
    const seen = shown * Math.min(2, window.devicePixelRatio || 1);
    const thread = typeof options.pitch === 'number' ? options.pitch : options.pitch();
    const size = [cssWidth, cssHeight, seen, thread].join();
    if (size === measured) return false;
    measured = size;
    const isLost = thread * seen < LOST;
    density = Math.min(isLost ? 1 : seen, Math.sqrt(MAX_PIXELS / (cssWidth * cssHeight)));
    pitch = Math.max(FINEST, Math.round(thread * density));
    [width, height] = [Math.round(cssWidth * density), Math.round(cssHeight * density)];
    canvas.width = isLost ? Math.max(1, Math.round(cssWidth * seen)) : width;
    canvas.height = isLost ? Math.max(1, Math.round(cssHeight * seen)) : height;
    press = host && !isSlow ? createPress(width / pitch, height / pitch) : null;
    traceFigure();
    return true;
  }

  function fit() {
    if (measure() && isSeen) paint();
  }

  function traceFigure() {
    if (!trace || width === 0) return;
    const [columns, rows] = [Math.ceil(width / pitch), Math.ceil(height / pitch)];
    figure = trace({ columns, rows, pitch: pitch / density });
  }

  function paint() {
    if (!context || !look || width === 0) return;
    const isWeaving = woven < 1;
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (isWeaving && previous) context.drawImage(previous, 0, 0, canvas.width, canvas.height);
    if (isWeaving && woven === 0) return;
    const made = look(lit.amount > 0 ? lit : undefined);
    const isWoven = weave(canvas, width, height, {
      weave: made,
      pitch,
      figure: figure && figureInk ? { canvas: figure, ink: figureInk } : undefined,
      fell: isWeaving ? ease(woven) * (height / pitch + BARE_ROWS) - BARE_ROWS : undefined,
      bare: BARE_ROWS,
      press: press?.field,
      pinked: (options.pinked ?? 0) * density,
      drape,
    });
    if (isWoven) return;
    dyeFlat(context, made, pitch);
    options.onPlain?.();
  }

  /** Shows everything finished and lets nothing move any more. */
  function giveUp() {
    isSlow = true;
    previous = press = null;
    woven = 1;
    lit = { ...lit, amount: litGoal };
  }

  function tick(now: number) {
    const waited = (now - last) / 1000;
    const passed = Math.min(0.05, waited);
    last = now;
    late = waited > LATE ? late + 1 : 0;
    if (isSlow || late >= LATE_FRAMES) giveUp();
    const settling = press?.settle(passed) ?? null;
    let isBusy = settling === 'threads';
    if (woven < 1) {
      if (wait > 0) wait -= passed;
      else woven = Math.min(1, woven + passed / seconds);
      if (woven >= 1) previous = null;
      isBusy = true;
    }
    if (lit.amount !== litGoal) {
      const step = seconds > 0 ? passed / LIGHT_SECONDS : 1;
      const amount =
        litGoal > lit.amount ? Math.min(litGoal, lit.amount + step) : Math.max(litGoal, lit.amount - step);
      lit = { ...lit, amount };
      isBusy = true;
    }
    const isFading = settling === 'nap' && !isBusy;
    if (!isFading || now - painted > FADING_MS) {
      paint();
      painted = now;
    }
    frame = (isBusy || isFading) && isSeen ? requestAnimationFrame(tick) : 0;
  }

  function run() {
    if (frame || !isSeen || !look) return;
    last = performance.now();
    late = 0;
    frame = requestAnimationFrame(tick);
  }

  const sight = new IntersectionObserver(([entry]) => {
    isSeen = entry?.isIntersecting ?? false;
    if (isSeen && width === 0) measure();
    run();
  });
  const resize = new ResizeObserver(fit);
  function handleWindowResize() {
    window.clearTimeout(resizing);
    // A preview's scale changes with the window, and that does not resize the canvas itself.
    resizing = window.setTimeout(fit, 150);
  }
  sight.observe(canvas);
  resize.observe(canvas);
  window.addEventListener('resize', handleWindowResize);
  const letGo = host ? takePointer(host, canvas, (stroke) => strokeCloth(stroke)) : null;

  function strokeCloth({ x, y, dx, dy }: Stroke) {
    if (!press) return;
    const size = pitch / density;
    // A quick pointer skips ahead between events: fill in the way it came.
    const steps = Math.min(24, Math.max(1, Math.ceil(Math.hypot(dx, dy) / (size * 5))));
    for (let step = 1; step <= steps; step++) {
      const back = 1 - step / steps;
      press.stroke((x - dx * back) / size, (y - dy * back) / size, dx / size / steps, dy / size / steps);
    }
    run();
  }

  return {
    show(key, next) {
      look = next;
      if (key !== shownKey && shownKey !== '' && seconds > 0) {
        previous = document.createElement('canvas');
        [previous.width, previous.height] = [canvas.width, canvas.height];
        if (canvas.width > 0) previous.getContext('2d')?.drawImage(canvas, 0, 0);
        woven = 0;
        wait = 0;
      }
      shownKey = key;
      run();
    },
    light(stripe) {
      if (stripe !== null) lit = { stripe, amount: lit.stripe === stripe ? lit.amount : 0 };
      litGoal = stripe === null ? 0 : 1;
      run();
    },
    retrace() {
      traceFigure();
      run();
    },
    destroy() {
      cancelAnimationFrame(frame);
      window.clearTimeout(resizing);
      sight.disconnect();
      resize.disconnect();
      window.removeEventListener('resize', handleWindowResize);
      letGo?.();
    },
  };
}

/** The cloth's colours without its threads, for browsers that cannot weave. */
function dyeFlat(context: CanvasRenderingContext2D, { warp, weft }: Weave, pitch: number) {
  const { width, height } = context.canvas;
  const dye = (yarns: readonly Rgb[], at: number) => {
    context.fillStyle = `rgb(${yarns[at % yarns.length]?.join(' ') ?? '128 128 128'})`;
  };
  for (let column = 0; column * pitch < width; column++) {
    dye(warp, column);
    context.fillRect(column * pitch, 0, pitch, height);
  }
  context.globalAlpha = 0.5;
  for (let row = 0; row * pitch < height; row++) {
    dye(weft, row);
    context.fillRect(0, row * pitch, width, pitch);
  }
  context.globalAlpha = 1;
}

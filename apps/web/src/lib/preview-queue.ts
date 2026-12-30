/**
 * Whole pages are a lot to build. This lets the previews on a screen be built one after another: the
 * one nearest the middle first, never while the page is being scrolled, and with room for the
 * browser to breathe in between. So a list of them scrolls smoothly on a slow machine too.
 */

type Waiting = { element: Element; start: () => void };

/** Scrolling has stopped when nothing moved for this long. */
const REST_MS = 140;
/** The next one starts when the browser has nothing to do, or after this long at most. */
const BREATHE_MS = 900;

const waiting = new Set<Waiting>();
let movedAt = -Infinity;
let timer: ReturnType<typeof setTimeout> | undefined;
let isBreathing = false;

/** How far the middle of something is from the middle of the window. */
export function distanceToMiddle(box: { top: number; height: number }, windowHeight: number): number {
  return Math.abs(box.top + box.height / 2 - windowHeight / 2);
}

function findNearest(): Waiting | null {
  let nearest: Waiting | null = null;
  let best = Infinity;
  for (const item of waiting) {
    const distance = distanceToMiddle(item.element.getBoundingClientRect(), window.innerHeight);
    if (distance < best) [nearest, best] = [item, distance];
  }
  return nearest;
}

function handleScroll() {
  movedAt = performance.now();
}

function plan(ms: number) {
  clearTimeout(timer);
  timer = setTimeout(work, ms);
}

function work() {
  if (isBreathing || waiting.size === 0) return;
  const rest = REST_MS - (performance.now() - movedAt);
  if (rest > 0) {
    plan(rest);
    return;
  }
  const next = findNearest();
  if (!next) return;
  remove(next);
  next.start();
  isBreathing = true;
  const goOn = () => {
    isBreathing = false;
    work();
  };
  // Safari has no requestIdleCallback.
  if ('requestIdleCallback' in window) window.requestIdleCallback(goOn, { timeout: BREATHE_MS });
  else setTimeout(goOn, REST_MS);
}

function remove(item: Waiting) {
  waiting.delete(item);
  if (waiting.size === 0) window.removeEventListener('scroll', handleScroll, true);
}

/** Asks to be built. `start` is called when it is its turn. Returns a way to leave the queue. */
export function joinPreviewQueue(element: Element, start: () => void): () => void {
  const item = { element, start };
  if (waiting.size === 0) {
    window.addEventListener('scroll', handleScroll, { capture: true, passive: true });
  }
  waiting.add(item);
  plan(REST_MS / 2);
  return () => remove(item);
}

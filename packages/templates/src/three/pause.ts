/** Scrolling has stopped when nothing moved for this long. */
const REST_MS = 120;
/** Somebody who never stops scrolling still gets the scene: no step waits for longer than this. */
const PATIENCE_MS = 260;

let movedAt = -Infinity;
let isListening = false;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Between two pieces of heavy work: lets the browser answer the reader, and lets a scroll come to rest. A
 * scene that is made in steps never holds up the page for as long as all of them take together.
 */
export async function pause(): Promise<void> {
  if (!isListening) {
    isListening = true;
    const note = () => (movedAt = performance.now());
    // The page may scroll in the window or in a box of the app: both are heard on their way down.
    window.addEventListener('scroll', note, { passive: true, capture: true });
  }
  await sleep(0);
  const until = performance.now() + PATIENCE_MS;
  for (;;) {
    const now = performance.now();
    const rest = Math.min(REST_MS - (now - movedAt), until - now);
    if (rest <= 0) return;
    await sleep(rest);
  }
}

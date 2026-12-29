/** How fast the lamp catches up with the pointer, and how fast it lights up. Per second. */
const FOLLOW = 9;
const LIGHT_UP = 6;
/** Closer than this, in pixels and in brightness, counts as arrived. */
const ARRIVED = 0.2;
const LIT = 0.004;

/**
 * Moves the lamp under a table of sheets. Each `[data-sheet]` gets the lamp's place measured from
 * its own corner, as `--lamp-x` and `--lamp-y`, and the table gets the brightness as `--lamp-on`.
 * The styles are in globals.css. Runs only while something is still changing.
 */
export function followLamp(table: HTMLElement): () => void {
  const isStill = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0 };
  const lamp = { x: 0, y: 0, on: 0 };
  let isOver = false;
  let frame = 0;
  let last = 0;

  function place(element: HTMLElement) {
    const box = element.getBoundingClientRect();
    return { element, x: lamp.x - box.left, y: lamp.y - box.top };
  }

  function step(now: number) {
    const seconds = Math.min((now - last) / 1000, 0.05);
    last = now;
    const pull = isStill.matches ? 1 : 1 - Math.exp(-FOLLOW * seconds);
    const target = isOver ? 1 : 0;
    lamp.x += (pointer.x - lamp.x) * pull;
    lamp.y += (pointer.y - lamp.y) * pull;
    lamp.on += (target - lamp.on) * (1 - Math.exp(-LIGHT_UP * seconds));

    // Read every place first, then write: one layout, not one per sheet.
    const sheets = [table, ...table.querySelectorAll<HTMLElement>('[data-sheet]')].map(place);
    for (const { element, x, y } of sheets) {
      element.style.setProperty('--lamp-x', `${x.toFixed(1)}px`);
      element.style.setProperty('--lamp-y', `${y.toFixed(1)}px`);
    }
    table.style.setProperty('--lamp-on', lamp.on.toFixed(3));

    const isMoving = Math.hypot(pointer.x - lamp.x, pointer.y - lamp.y) > ARRIVED;
    const isChanging = Math.abs(target - lamp.on) > LIT;
    frame = isMoving || isChanging ? requestAnimationFrame(step) : 0;
  }

  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  function move(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    // Coming in from the dark, the lamp starts where the pointer is.
    if (!isOver && lamp.on < 0.05) Object.assign(lamp, pointer);
    isOver = true;
    wake();
  }

  function leave() {
    isOver = false;
    wake();
  }

  table.addEventListener('pointermove', move);
  table.addEventListener('pointerleave', leave);
  return () => {
    cancelAnimationFrame(frame);
    table.removeEventListener('pointermove', move);
    table.removeEventListener('pointerleave', leave);
  };
}

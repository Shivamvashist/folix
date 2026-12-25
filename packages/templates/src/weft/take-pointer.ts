/** A movement over the cloth, in the cloth's own CSS pixels. */
export type Stroke = { x: number; y: number; dx: number; dy: number };

/** Reports how a mouse or finger moves over the cloth. A press counts as a poke. Returns a way to stop. */
export function takePointer(
  host: HTMLElement,
  canvas: HTMLElement,
  onStroke: (stroke: Stroke) => void,
): () => void {
  let from: { x: number; y: number } | null = null;

  function locate(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    const shown = box.width / canvas.offsetWidth || 1;
    return { x: (event.clientX - box.left) / shown, y: (event.clientY - box.top) / shown };
  }
  function handleMove(event: PointerEvent) {
    const at = locate(event);
    if (from) onStroke({ ...at, dx: at.x - from.x, dy: at.y - from.y });
    from = at;
  }
  function handleDown(event: PointerEvent) {
    // A poke pushes the threads away on every side.
    const at = locate(event);
    from = at;
    for (const [dx, dy] of [
      [34, 0],
      [-34, 0],
      [0, 34],
      [0, -34],
    ] as const) {
      onStroke({ x: at.x + dx, y: at.y + dy, dx, dy });
    }
  }
  function handleLeave() {
    from = null;
  }
  host.addEventListener('pointermove', handleMove, { passive: true });
  host.addEventListener('pointerdown', handleDown, { passive: true });
  host.addEventListener('pointerleave', handleLeave);
  host.addEventListener('pointercancel', handleLeave);
  return () => {
    host.removeEventListener('pointermove', handleMove);
    host.removeEventListener('pointerdown', handleDown);
    host.removeEventListener('pointerleave', handleLeave);
    host.removeEventListener('pointercancel', handleLeave);
  };
}

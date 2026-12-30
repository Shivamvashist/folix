/** How far something has come through the window, 0 when it comes in below and 1 when it has left above. */
export function readPassage(thing: Element | null): number {
  const box = thing?.getBoundingClientRect();
  if (!box || box.height === 0) return 0;
  return Math.min(1, Math.max(0, (window.innerHeight - box.top) / (window.innerHeight + box.height)));
}

/** Turns scrolling into a turn of the wheel: the page moves in jumps, and a pot goes after it smoothly. */
export class Roll {
  private shown: number | null = null;

  /** How much further it has come since the last picture. */
  step(seconds: number, progress: number, isPlain: boolean): number {
    if (this.shown === null || isPlain) {
      this.shown = progress;
      return 0;
    }
    const before = this.shown;
    this.shown += (progress - before) * (1 - Math.exp(-seconds * 6));
    return this.shown - before;
  }
}

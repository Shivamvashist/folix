import { press, type Touch, untouched } from './shape';

/** The one lump of clay of the page. What a visitor does to it on the wheel is still there at the end. */
export class Clay {
  touch: Touch = untouched();
  isTouched = false;
  private readonly listeners = new Set<() => void>();

  press(at: number, by: number, pull = 0): void {
    press(this.touch, at, by, pull);
    this.isTouched = true;
    this.tell();
  }

  startAgain(): void {
    this.touch = untouched();
    this.isTouched = false;
    this.tell();
  }

  listen(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private tell() {
    for (const listener of this.listeners) listener();
  }
}

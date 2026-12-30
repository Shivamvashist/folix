import { GLOW, type Papers } from './palette';

type Context = CanvasRenderingContext2D;
type Path = (path: Context) => void;
type Words = { text: string; x: number; y: number; size: number; room: number };
type Step =
  | { kind: 'cut' | 'mark'; colour: string; path: Path }
  | { kind: 'light'; path: Path }
  | { kind: 'words'; colour: string; isCut: boolean; words: Words; isLit: boolean };

/** The white edge that is left around a shape that was cut out of printed card. */
const EDGE = 0.07;
/** Letters are set in hundredths: browsers will not draw a font smaller than a pixel well. */
const LETTER_UNIT = 100;

export type Drawing = { colour: HTMLCanvasElement; light: HTMLCanvasElement | null };

type PenOptions = {
  papers: Papers;
  /** From the crease to the side of the card, and from the page to its top. */
  width: number;
  height: number;
  /** The font for words on a card, as CSS. */
  font: string;
};

/**
 * Cuts one card out of paper. A scene draws in the units of the book, from the crease: x runs left and
 * right of it, y up from the page. `cut` adds a piece of coloured card, `mark` prints on it, and `light`
 * is a hole that shines when the lamp is off.
 */
export class Pen {
  readonly papers: Papers;
  readonly width: number;
  readonly height: number;
  private readonly font: string;
  private readonly steps: Step[] = [];

  constructor({ papers, width, height, font }: PenOptions) {
    this.papers = papers;
    this.width = width;
    this.height = height;
    this.font = font;
  }

  cut(colour: string, path: Path) {
    this.steps.push({ kind: 'cut', path, colour });
  }

  mark(colour: string, path: Path) {
    this.steps.push({ kind: 'mark', path, colour });
  }

  light(path: Path) {
    this.steps.push({ kind: 'light', path });
  }

  /** Words centred on x and standing on y, made smaller where they need more than `room`. Lit ones shine at night. */
  words(colour: string, words: Words, { isCut = false, isLit = false } = {}) {
    this.steps.push({ kind: 'words', colour, words, isCut, isLit });
  }

  /** Draws everything: first the white edge around the whole silhouette, then the card and the print. */
  finish(density: number): Drawing {
    const colour = this.paint(density, (context) => {
      context.lineJoin = 'round';
      context.strokeStyle = this.papers.pale;
      context.lineWidth = EDGE * 2;
      for (const step of this.steps) {
        if (step.kind === 'cut') {
          context.beginPath();
          step.path(context);
          context.stroke();
        } else if (step.kind === 'words' && step.isCut) this.write(context, step.words, 'strokeText');
      }
      for (const step of this.steps) this.fill(context, step);
    });
    const lights = this.steps.filter(
      (step) => step.kind === 'light' || (step.kind === 'words' && step.isLit),
    );
    if (lights.length === 0) return { colour, light: null };
    const light = this.paint(density / 2, (context) => {
      context.fillStyle = '#000';
      context.fillRect(-this.width, 0, this.width * 2, this.height);
      context.fillStyle = GLOW;
      for (const step of lights) {
        if (step.kind === 'words') {
          this.write(context, step.words, 'fillText');
          continue;
        }
        context.beginPath();
        step.path(context);
        context.fill();
      }
    });
    return { colour, light };
  }

  private fill(context: Context, step: Step) {
    context.globalAlpha = step.kind === 'light' ? 0.5 : 1;
    context.fillStyle = step.kind === 'light' ? this.papers.ink : step.colour;
    if (step.kind === 'words') return this.write(context, step.words, 'fillText');
    context.beginPath();
    step.path(context);
    context.fill();
  }

  private write(context: Context, words: Words, how: 'fillText' | 'strokeText') {
    const { text, x, y, size, room } = words;
    context.save();
    context.translate(x, y);
    context.font = `${size * LETTER_UNIT}px ${this.font}`;
    context.textAlign = 'center';
    const wide = context.measureText(text).width / LETTER_UNIT;
    const scale = Math.min(1, room / Math.max(wide, 0.01)) / LETTER_UNIT;
    context.scale(scale, -scale);
    context.lineWidth = (EDGE * 2) / scale;
    context[how](text, 0, 0);
    context.restore();
  }

  private paint(density: number, draw: (context: Context) => void): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(this.width * 2 * density);
    canvas.height = Math.round(this.height * density);
    const context = canvas.getContext('2d');
    if (!context) return canvas;
    context.translate(canvas.width / 2, canvas.height);
    context.scale(density, -density);
    draw(context);
    return canvas;
  }
}

import { placeRow, type PrintWord } from './microprint';

/** How much closer the middle of the glass brings things. */
export const ZOOM = 3.4;
/** Height of a printed line, and of its letters, in pixels of the page. */
const LINE = 5;
const LETTER = 3.9;
const GAP = 3;
/** The glass bends towards its rim: each ring is drawn a little less close than the one inside it. */
const RIM = 0.2;

type Glyph = { text: string; x: number; y: number };
export type LensColours = { paper: string; ground: string; print: string };

export type LensView = {
  /** Reads where the letters of the name stand. After a resize, or when its font has arrived. */
  measure: () => void;
  /** Draws what is under the glass, its middle at a point of the stage. */
  draw: (x: number, y: number) => void;
};

type LensOptions = {
  canvas: HTMLCanvasElement;
  /** What the glass lies on, and the name in it. */
  stage: HTMLElement;
  name: HTMLElement;
  words: readonly PrintWord[];
  colours: LensColours;
  /** Diameter of the glass in pixels. */
  size: number;
};

/**
 * Draws the page as a glass over it would show it: the letters of the name as they really stand,
 * larger, and only from this close the small print they are made of.
 */
export function createLensView(options: LensOptions): LensView | null {
  const { canvas, stage, name, words, colours, size } = options;
  const context = canvas.getContext('2d');
  const layer = document.createElement('canvas');
  const print = layer.getContext('2d');
  if (!context || !print) return null;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  for (const each of [canvas, layer]) {
    each.width = Math.round(size * density);
    each.height = Math.round(size * density);
  }
  const radius = size / 2;
  let glyphs: Glyph[] = [];
  let font = '';
  let family = '';
  let widths: number[] = [];

  function measure() {
    if (!print) return;
    const style = getComputedStyle(name);
    family = style.fontFamily;
    font = `${style.fontWeight} ${style.fontSize} ${family}`;
    const origin = stage.getBoundingClientRect();
    print.font = font;
    const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = print.measureText('H');
    const range = document.createRange();
    const walker = document.createTreeWalker(name, NodeFilter.SHOW_TEXT);
    glyphs = [];
    // Letter by letter, so the spacing is the page's own whatever the browser can do on a canvas.
    while (walker.nextNode()) {
      const node = walker.currentNode;
      let at = 0;
      for (const letter of node.textContent ?? '') {
        range.setStart(node, at);
        range.setEnd(node, at + letter.length);
        at += letter.length;
        const box = range.getBoundingClientRect();
        if (letter.trim() === '' || box.width === 0) continue;
        const baseline = box.top + (box.height - (ascent + descent)) / 2 + ascent;
        glyphs.push({ text: letter, x: box.left - origin.left, y: baseline - origin.top });
      }
    }
    widths = words.map((word) => {
      print.font = `${word.isStrong ? 700 : 400} ${LETTER}px ${family}`;
      return print.measureText(word.text).width + GAP;
    });
  }

  function writeName(target: CanvasRenderingContext2D, colour: string) {
    target.font = font;
    target.fillStyle = colour;
    for (const { text, x, y } of glyphs) target.fillText(text, x, y);
  }

  function look(target: CanvasRenderingContext2D, x: number, y: number, zoom: number) {
    const scale = density * zoom;
    target.setTransform(scale, 0, 0, scale, (radius - x * zoom) * density, (radius - y * zoom) * density);
  }

  function draw(x: number, y: number) {
    if (!context || !print) return;
    // The name again, and its small print only where there are letters.
    print.globalCompositeOperation = 'source-over';
    print.setTransform(1, 0, 0, 1, 0, 0);
    print.clearRect(0, 0, layer.width, layer.height);
    look(print, x, y, ZOOM);
    writeName(print, colours.ground);
    print.globalCompositeOperation = 'source-atop';
    print.fillStyle = colours.print;
    const reach = radius / ZOOM;
    for (let row = Math.floor((y - reach) / LINE); row * LINE < y + reach + LINE; row++) {
      for (const { index, x: at } of placeRow(widths, row, x - reach, x + reach)) {
        const word = words[index];
        if (!word) continue;
        print.font = `${word.isStrong ? 700 : 400} ${LETTER}px ${family}`;
        print.fillText(word.text, at, row * LINE);
      }
    }

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = colours.paper;
    context.fillRect(0, 0, canvas.width, canvas.height);
    // A ring for every pixel, or the bend shows as steps.
    const rings = Math.ceil(radius * RIM * density);
    for (let ring = 0; ring <= rings; ring++) {
      const share = ring / rings;
      context.save();
      context.setTransform(density, 0, 0, density, 0, 0);
      context.beginPath();
      context.arc(radius, radius, radius * (1 - RIM * share), 0, Math.PI * 2);
      context.clip();
      context.fillStyle = colours.paper;
      context.fillRect(0, 0, size, size);
      if (ring === rings) {
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.drawImage(layer, 0, 0);
      } else {
        look(context, x, y, 1.15 + (ZOOM - 1.15) * Math.sin((share * Math.PI) / 2));
        writeName(context, colours.ground);
      }
      context.restore();
    }
  }

  return { measure, draw };
}

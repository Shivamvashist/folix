import type { Threads } from './cloth-view';

/** Letters shorter than this many threads cannot be read once woven. */
const LEAST_THREADS = 17;
const LATIN = /^[\u0021-\u024f]+$/;

/** Whether text this size, in CSS pixels, still reads when woven at this thread width. */
export function isWeavable(fontSize: number, pitch: number): boolean {
  return fontSize / pitch >= LEAST_THREADS;
}

/**
 * Copies the text of an element, word for word where the browser laid it out, onto a canvas with
 * one pixel per thread. That is the drawing the loom follows to weave the name in.
 */
export function traceText(
  element: HTMLElement,
  frame: HTMLElement,
  { columns, rows, pitch }: Threads,
): HTMLCanvasElement | null {
  const style = getComputedStyle(element);
  if (!isWeavable(parseFloat(style.fontSize), pitch)) return null;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [columns, rows];
  const context = canvas.getContext('2d');
  if (!context) return null;

  const box = frame.getBoundingClientRect();
  const shown = box.width / frame.offsetWidth || 1;
  context.scale(1 / pitch, 1 / pitch);
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.textBaseline = 'alphabetic';
  const canSpace = 'letterSpacing' in context;
  if (canSpace && style.letterSpacing !== 'normal') context.letterSpacing = style.letterSpacing;

  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? '';
    const draw = (start: number, end: number) => {
      range.setStart(node, start);
      range.setEnd(node, end);
      const places = range.getClientRects();
      const place = places[0];
      if (!place || places.length > 1) return places.length <= 1;
      const piece = text.slice(start, end);
      const ascent = context.measureText(piece).fontBoundingBoxAscent;
      context.fillText(piece, (place.left - box.left) / shown, (place.top - box.top) / shown + ascent);
      return true;
    };
    for (const { index, 0: word } of text.matchAll(/\S+/g)) {
      // Whole words keep their shaping. Letter by letter when the browser cannot space them, or
      // when a long word was broken over two lines.
      if ((canSpace || !LATIN.test(word)) && draw(index, index + word.length)) continue;
      let at = index;
      for (const letter of word) {
        draw(at, at + letter.length);
        at += letter.length;
      }
    }
  }
  return canvas;
}

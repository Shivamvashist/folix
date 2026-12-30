'use client';

import { type RefObject, useEffect, useEffectEvent, useRef, useState } from 'react';

import type { Papers } from './palette';
import type { Reader } from './reader';
import type { Spread } from './spreads';

type BookOptions = {
  rootRef: RefObject<HTMLElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  name: string;
  spreads: readonly Spread[];
  papers: Papers;
  isNight: boolean;
  /** The editor: pages turn with the text, and nothing moves by itself. */
  isStill: boolean;
  /** Called with the number of the open spread. */
  onRead: (index: number) => void;
};

/** The most pixels drawn for each pixel of the page: past two, nobody sees the difference. */
const MOST_PIXELS = 2;
/** How long to wait for the next letter before the book is made again, in the editor. */
const TYPING = 450;

/**
 * How many leaves are turned where the page is now. A leaf turns while the part of the text it leads
 * to comes up through the window.
 */
function readTarget(root: HTMLElement): number {
  const marks = [...root.querySelectorAll('[data-spread]')].slice(1);
  const stage = root.querySelector('[data-stage]')?.getBoundingClientRect();
  const text = marks[0]?.getBoundingClientRect();
  const high = window.innerHeight;
  // On a phone the book lies over the text, so there is less of the window to read in.
  const isAbove = stage && text ? stage.width > text.width * 0.9 && stage.left <= text.left + 1 : false;
  const [from, to] = isAbove ? [high * 1.02, high * 0.7] : [high * 0.92, high * 0.42];
  return marks.reduce((turned, mark) => {
    const share = (from - mark.getBoundingClientRect().top) / (from - to);
    return turned + Math.min(1, Math.max(0, share));
  }, 1);
}

/**
 * Brings the book to life. Everything that draws is loaded after the text, and it draws only while
 * something moves. Without WebGL the same scenes are shown as flat pictures.
 */
export function useBook(options: BookOptions) {
  const { rootRef, canvasRef, name, spreads, papers, isNight, isStill, onRead } = options;
  const [isDrawn, setIsDrawn] = useState(false);
  const readerRef = useRef<Reader | null>(null);
  const progressRef = useRef<number | null>(null);
  const key = JSON.stringify([name, spreads]);

  const read = useEffectEvent((root: HTMLElement, isCalm: boolean) => ({
    target: root.closest('[inert]') ? 1 : readTarget(root),
    night: isNight ? 1 : 0,
    isStill: isStill || isCalm,
  }));
  const report = useEffectEvent((index: number) => onRead(index));
  const getPages = useEffectEvent(() => ({ name, spreads }));

  useEffect(() => {
    const [root, canvas] = [rootRef.current, canvasRef.current];
    if (!root || !canvas) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isPreview = root.closest('[inert]') !== null;
    let isGone = false;
    let tidy: (() => void) | null = null;

    async function open(root: HTMLElement, canvas: HTMLCanvasElement) {
      const font = getComputedStyle(canvas).fontFamily;
      const [{ Book }, { Reader }, { drawFlat }] = await Promise.all([
        import('./book'),
        import('./reader'),
        import('./flat'),
        // A font that fails to arrive is no reason to have no book.
        document.fonts.load(`40px ${font}`, name).catch(() => []),
      ]);
      if (isGone) return;
      const pages = getPages();
      const book = new Book({ ...pages, papers, font });
      await book.prepare().catch(() => undefined);
      if (isGone) {
        book.dispose();
        return;
      }
      const reader = new Reader({
        book,
        canvas,
        read: () => read(root, calm.matches || isPreview),
        from: progressRef.current,
        drawFlat: (index) => {
          const spread = pages.spreads[index];
          if (spread) drawFlat(canvas, spread, papers, font);
        },
      });
      readerRef.current = reader;
      let shown = -1;

      const turn = () => {
        const index = Math.max(0, Math.round(readTarget(root)) - 1);
        if (index !== shown) report((shown = index));
        reader.wake();
      };
      const fit = () => {
        const box = canvas.getBoundingClientRect();
        if (box.width === 0) return;
        const sharp = Math.min(MOST_PIXELS, window.devicePixelRatio || 1);
        canvas.width = Math.round(box.width * sharp);
        canvas.height = Math.round(box.height * sharp);
        book.resize(box.width, box.height);
        reader.show(true);
      };
      const observer = new ResizeObserver(fit);
      observer.observe(canvas);
      fit();
      turn();
      setIsDrawn(true);

      // The page may scroll in the window or in a box of the editor: scrolling is heard on its way down.
      if (!isPreview) window.addEventListener('scroll', turn, { passive: true, capture: true });
      tidy = () => {
        window.removeEventListener('scroll', turn, { capture: true });
        observer.disconnect();
        progressRef.current = reader.progress;
        reader.stop();
        readerRef.current = null;
        book.dispose();
      };
    }

    // The first book opens at once. While somebody types, a new one waits for a pause.
    const timer = window.setTimeout(() => void open(root, canvas), progressRef.current === null ? 0 : TYPING);
    return () => {
      isGone = true;
      window.clearTimeout(timer);
      tidy?.();
    };
  }, [rootRef, canvasRef, key, name, papers]);

  useEffect(() => readerRef.current?.wake(), [isNight]);

  return { isDrawn, readerRef };
}

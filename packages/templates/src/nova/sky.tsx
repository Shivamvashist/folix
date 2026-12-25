'use client';

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Dial } from './dial';
import type { Sky } from './sky-data';
import { createSkyView, type SkyView } from './sky-view';

type SkyActions = {
  /** Turns the sky to these and lights them. Null lets go. */
  look: (targetIds: readonly string[] | null) => void;
  /** The drawing, for the opening, where a hand can turn it. Null until it is there. */
  getView: () => SkyView | null;
  /** From the window to the drawing. */
  toSky: (clientX: number, clientY: number) => { x: number; y: number };
};

/** Without a sky around it, a part of the page simply has nothing to look at. */
const SkyContext = createContext<SkyActions>({
  look: () => undefined,
  getView: () => null,
  toSky: (x, y) => ({ x, y }),
});
export const useSky = () => useContext(SkyContext);

/** How far down the window someone reads: 0 at the top, 1 at the bottom. */
const READING_LINE = 0.42;

type NightSkyProps = {
  sky: Sky | null;
  accent: string;
  /** In the editor: a finished picture that does not answer. */
  isStill: boolean;
  className: string;
  children: ReactNode;
};

/**
 * The one sky behind the whole page. It fills the window, stays where it is while the page is
 * read, and turns to whatever a part of the page asks it to look at.
 */
export function NightSky({ sky, accent, isStill, className, children }: NightSkyProps) {
  const holdRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<SkyView | null>(null);
  const [year, setYear] = useState(sky?.last ?? 0);
  // Edits make a new object of the same sky: only a real change draws it anew.
  const key = JSON.stringify(sky);
  /** What a hand rests on goes before what is being read. */
  const hand = useRef<readonly string[] | null>(null);
  const reading = useRef<readonly string[] | null>(null);
  const lit = useRef<string | null>(null);
  const [litId, setLitId] = useState<string | null>(null);

  const show = useCallback(() => {
    const view = viewRef.current;
    const targetIds = hand.current ?? reading.current;
    const wanted = targetIds?.join(' ') ?? null;
    if (!view || lit.current === wanted) return;
    lit.current = wanted;
    setLitId(targetIds?.length === 1 ? (targetIds[0] ?? null) : null);
    view.light(targetIds);
    const known = JSON.parse(key) as Sky | null;
    const trail = known?.trails.filter(({ targetId }) => targetIds?.includes(targetId)).at(-1);
    if (trail && !isDialSeen(dialRef.current)) view.turnTo(Math.floor(trail.end));
  }, [key]);

  const onYear = useEffectEvent((next: number) => setYear(next));

  useEffect(() => {
    const [hold, canvas] = [holdRef.current, canvasRef.current];
    if (!hold || !canvas) return;
    const isCalm = isStill || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const view = createSkyView({
      canvas,
      sky: JSON.parse(key) as Sky | null,
      accent,
      isCalm,
      onYear,
      onDraw({ poleX, poleY, outer }, away) {
        const dial = dialRef.current;
        if (!dial) return;
        const seen = Math.max(0, 1 - away * 4);
        dial.style.transform = `translate(${poleX}px, ${poleY}px)`;
        dial.style.opacity = String(seen);
        dial.style.visibility = seen === 0 ? 'hidden' : 'visible';
        dial.style.setProperty('--outer', `${outer}px`);
      },
    });
    viewRef.current = view;
    if (!view) return;

    // Where the page has got to is where the held sky has got to inside it. That also works in a
    // preview, which moves the page and its sticky parts by hand.
    function follow() {
      if (!hold?.parentElement || !view) return;
      const box = hold.getBoundingClientRect();
      const scale = box.width / Math.max(1, hold.offsetWidth);
      const scrolled = (box.top - hold.parentElement.getBoundingClientRect().top) / (scale || 1);
      const at = Math.min(1, Math.max(0, scrolled / (hold.offsetHeight * 0.85)));
      view.move(at * at * (3 - 2 * at), scrolled);
      if (isStill) return;
      const line = box.top + box.height * READING_LINE;
      const read = [
        ...(hold.parentElement.parentElement ?? hold).querySelectorAll<HTMLElement>('[data-trail]'),
      ].find((part) => {
        const { top, bottom } = part.getBoundingClientRect();
        return top <= line && line < bottom;
      });
      const id = read?.dataset.trail;
      reading.current = id ? [id] : null;
      show();
    }
    const resized = new ResizeObserver(() => {
      view.resize();
      follow();
    });
    resized.observe(canvas);
    const moved = new MutationObserver(follow);
    moved.observe(hold, { attributes: true, attributeFilter: ['style'] });
    window.addEventListener('scroll', follow, { passive: true });
    return () => {
      resized.disconnect();
      moved.disconnect();
      window.removeEventListener('scroll', follow);
      view.dispose();
      viewRef.current = null;
    };
  }, [accent, isStill, key, show]);

  const actions = useMemo<SkyActions>(
    () => ({
      look(targetIds) {
        hand.current = targetIds;
        show();
      },
      getView: () => viewRef.current,
      toSky(clientX, clientY) {
        const box = canvasRef.current?.getBoundingClientRect();
        return { x: clientX - (box?.left ?? 0), y: clientY - (box?.top ?? 0) };
      },
    }),
    [show],
  );

  return (
    <SkyContext value={actions}>
      <div className={`relative isolate ${className}`}>
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div
            ref={holdRef}
            className="sticky top-[var(--page-top,0px)] h-[calc(100svh-var(--page-top,0px))] max-h-full overflow-clip"
          >
            <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
            {sky ? (
              <div ref={dialRef} className="invisible absolute top-0 left-0">
                <Dial
                  sky={sky}
                  year={year}
                  litId={litId}
                  isStill={isStill}
                  onTurn={(next) => viewRef.current?.turnTo(next)}
                />
              </div>
            ) : null}
          </div>
        </div>
        {children}
      </div>
    </SkyContext>
  );
}

/** While the dial is on the screen the year belongs to whoever turns it, so resting lights only. */
function isDialSeen(dial: HTMLElement | null): boolean {
  return dial !== null && dial.style.visibility === 'visible' && Number(dial.style.opacity) > 0.5;
}

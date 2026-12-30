'use client';

import type { Theme } from '@folix/schema';
import {
  createContext,
  type PointerEvent,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { HEADING_FONTS } from '../fonts';
import { toPoint, useStage } from '../three/use-stage';
import { FlatFigure } from './flat-figure';
import { HOUSES } from './palette';
import { Rail, type RailStop } from './rail';
import type { Place, Realm } from './realm';
import type { SealFacts } from './seal';
import { FOCUS, getMantleStyle, MANTLE_CSS, PAGE, type Side } from './style';

type Ray = { seal: number; ray: number } | null;
type Court = {
  /** The ray of a seal that is lit, from the seal itself or from the result next to it. */
  ray: Ray;
  lightRay: (ray: Ray) => void;
  /** The group of skills whose ring comes forward, or -1. */
  ring: number;
  chooseRing: (ring: number) => void;
  /** How many roles have been read so far: each adds a piece of the armour. */
  worn: number;
  /** The figure has something to answer: a message arrived. */
  receive: () => void;
};

const CourtContext = createContext<Court | null>(null);

export function useCourt(): Court {
  const court = useContext(CourtContext);
  if (!court) throw new Error('This needs a Court around it');
  return court;
}

type CourtProps = {
  theme: Theme;
  seals: readonly SealFacts[];
  groups: readonly (readonly string[])[];
  roleCount: number;
  stops: readonly RailStop[];
  isEditing: boolean;
  children: ReactNode;
};

/** From this width the words stand beside the figure, and not under it. The same as `@4xl`. */
const WIDE = 896;
/** What is read is above this line, as a share of the window. */
const READING_LINE = 0.56;
/** The owner may be typing: the hall is built again once they stop. */
const SETTLE_MS = 900;

type Here = { stop: string; side: Side; kind: Place['kind'] };

/**
 * The hall behind the whole page. Each part of the page says where in it it takes place, with
 * `data-place`, `data-side` for its words and `data-role` for a role, and the camera goes there.
 */
export function Court({ theme, seals, groups, roleCount, stops, isEditing, children }: CourtProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isGazing = useRef(false);
  const [here, setHere] = useState<Here>({ stop: '', side: 'left', kind: 'opening' });
  const [ray, lightRay] = useState<Ray>(null);
  const [ring, chooseRing] = useState(-1);
  const [worn, setWorn] = useState(0);
  const { accent } = theme;
  const sceneKey = useSettled(JSON.stringify([accent, theme.fonts?.heading, seals, groups]), SETTLE_MS);

  const { state, stage } = useStage<Realm>({
    canvasRef,
    sceneKey,
    isCalm: isEditing,
    create: async () => {
      const font = `var(--t-heading, ${HEADING_FONTS['grenze-gotisch'].family})`;
      const [{ createRealm }, family] = await Promise.all([
        import('./realm'),
        loadFont(rootRef.current, font),
      ]);
      // A small preview stays at the opening: what hangs further down the hall is not made for it.
      const isPreview = rootRef.current?.closest('[inert]') != null;
      const hung = isPreview ? { seals: [], groups: [] } : { seals, groups };
      const realm = await createRealm({ house: HOUSES[accent], ...hung, font: family });
      const width = rootRef.current?.clientWidth ?? WIDE;
      realm.textSide = width < WIDE ? 0 : -1;
      return realm;
    },
    measure: () => {
      const root = rootRef.current;
      const act = stage.current?.act;
      if (!root || !act) return 0;
      const spot = readSpot(root);
      if (!spot) return 0;
      const { stop, side, place, read } = spot;
      act.textSide = root.clientWidth < WIDE ? 0 : side === 'left' ? -1 : 1;
      act.go(
        place.kind === 'armour' ? { kind: 'armour', worn: roleCount === 0 ? 1 : read / roleCount } : place,
      );
      if (stop !== here.stop || side !== here.side || place.kind !== here.kind)
        setHere({ stop, side, kind: place.kind });
      if (read !== worn) setWorn(read);
      return 0;
    },
  });

  useEffect(() => {
    const current = stage.current;
    if (!current) return;
    current.act.ray = ray?.ray ?? -1;
    current.act.ring = ring;
    current.wake();
  }, [ray, ring, stage]);

  const court = useMemo<Court>(
    () => ({
      ray,
      lightRay,
      ring,
      chooseRing,
      worn,
      receive: () => {
        stage.current?.act.receive();
        stage.current?.wake();
      },
    }),
    [ray, ring, worn, stage],
  );

  function attend(event: PointerEvent<HTMLDivElement>) {
    const [root, canvas, current] = [rootRef.current, canvasRef.current, stage.current];
    if (!root || !canvas || !current || isEditing) return;
    root.style.setProperty('--torch-x', `${event.clientX}px`);
    root.style.setProperty('--torch-y', `${event.clientY}px`);
    const { act } = current;
    const point = toPoint(event, canvas);
    if (!isGazing.current && !isCalm()) act.attention = toAttention(point, act.textSide);
    if (!isOnWords(event.target)) {
      const found = act.find(point.x, point.y);
      act.grip.isNear = found === 'mask' && event.pointerType === 'mouse';
      const index = typeof found === 'number' ? found : -1;
      const next = here.kind === 'seal' && index >= 0 ? { seal: act.sealIndex, ray: index } : null;
      if (next?.seal !== ray?.seal || next?.ray !== ray?.ray) lightRay(next);
      root.style.cursor = found === null ? '' : 'pointer';
    } else {
      act.grip.isNear = false;
      root.style.cursor = '';
    }
    current.wake();
  }

  /** The mask comes off for as long as it is held, and only then. */
  function hold(event: PointerEvent<HTMLDivElement>) {
    attend(event);
    const [canvas, current] = [canvasRef.current, stage.current];
    if (!canvas || !current || isEditing || event.button !== 0 || isOnWords(event.target)) return;
    const { x, y } = toPoint(event, canvas);
    if (current.act.find(x, y) !== 'mask') return;
    const { act, wake } = current;
    act.grip.isHeld = true;
    wake();
    const ending = new AbortController();
    const letGo = () => {
      act.grip.isHeld = false;
      ending.abort();
      wake();
    };
    // It may be let go anywhere, and a finger that starts to scroll lets go as well.
    for (const name of ['pointerup', 'pointercancel', 'blur'] as const)
      window.addEventListener(name, letGo, { signal: ending.signal });
  }

  /** A hold is not the start of a selection, and not a request for a menu. */
  function guard(event: { preventDefault: () => void }) {
    if (stage.current?.act.grip.isHeld) event.preventDefault();
  }

  function press(event: { clientX: number; clientY: number; target: EventTarget }) {
    const [canvas, current] = [canvasRef.current, stage.current];
    if (!canvas || !current || isEditing || isOnWords(event.target)) return;
    const { x, y } = toPoint(event, canvas);
    const found = current.act.find(x, y);
    if (found === 'figure' || found === 'mask') current.act.strike();
    else if (found !== null && !isCalm()) current.act.push(x + current.act.textSide * -0.45 < 0 ? -1 : 1);
    current.wake();
  }

  /** While somebody writes in the form, the figure looks at what they write. */
  function gaze(target: EventTarget, isLooking: boolean) {
    const [canvas, current] = [canvasRef.current, stage.current];
    if (isEditing || !(target instanceof Element)) return;
    const form = target.closest('form');
    if (!form || !canvas || !current) return;
    isGazing.current = isLooking;
    if (isCalm()) return;
    const box = form.getBoundingClientRect();
    const middle = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
    current.act.attention = isLooking
      ? toAttention(toPoint(middle, canvas), current.act.textSide)
      : { x: 0, y: 0 };
    current.wake();
  }

  return (
    <CourtContext value={court}>
      <div
        ref={rootRef}
        style={getMantleStyle(theme)}
        data-torch={isEditing ? undefined : ''}
        onPointerMove={attend}
        onPointerDown={hold}
        onPointerLeave={() => {
          if (!stage.current) return;
          stage.current.act.grip.isNear = false;
          stage.current.wake();
        }}
        onMouseDown={guard}
        onContextMenu={guard}
        onClick={press}
        onFocusCapture={(event) => gaze(event.target, true)}
        onBlurCapture={(event) => gaze(event.target, false)}
        onInputCapture={() => {
          if (isEditing || isCalm()) return;
          stage.current?.act.notice();
          stage.current?.wake();
        }}
        className={PAGE}
      >
        <style href="mantle" precedence="medium">
          {MANTLE_CSS}
        </style>
        <div className="sticky top-[var(--page-top,0px)] -mb-[calc(100svh-var(--page-top,0px))] h-[calc(100svh-var(--page-top,0px))] overflow-hidden">
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={`absolute inset-0 size-full transition-opacity duration-1000 motion-reduce:transition-none ${state === 'drawn' ? '' : 'opacity-0'}`}
          />
          {state === 'flat' ? (
            <div
              className={`absolute top-[2%] h-[48%] w-full @4xl:top-0 @4xl:h-full @4xl:w-1/2 ${here.side === 'left' ? '@4xl:right-0' : '@4xl:left-0'}`}
            >
              <FlatFigure />
            </div>
          ) : null}
          <Shade isShown={here.side === 'left'} className="bg-linear-to-r" />
          <Shade isShown={here.side === 'right'} className="bg-linear-to-l" />
        </div>
        {isEditing ? null : (
          // A layer of its own over the words, or they would take its clicks.
          <div className="pointer-events-none sticky top-[var(--page-top,0px)] z-10 -mb-[calc(100svh-var(--page-top,0px))] h-[calc(100svh-var(--page-top,0px))]">
            <Rail stops={stops} current={here.stop} isShown={here.kind !== 'opening'} className={FOCUS} />
          </div>
        )}
        <div className="relative">{children}</div>
      </div>
    </CourtContext>
  );
}

/** Night on the side of the words, so that they can be read in front of a window. */
function Shade({ isShown, className }: { isShown: boolean; className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 hidden from-[color-mix(in_oklab,var(--night)_92%,transparent)] from-38% to-transparent to-64% transition-opacity duration-700 motion-reduce:transition-none @4xl:block ${className} ${isShown ? '' : 'opacity-0'}`}
    />
  );
}

const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isOnWords = (target: EventTarget) =>
  target instanceof Element && target.closest('[data-words], nav') !== null;
const clamp = (value: number) => Math.min(1, Math.max(-1, value));

/** Where a point of the picture is, seen from the figure. It stands beside the words, or over them. */
function toAttention(point: { x: number; y: number }, textSide: number) {
  return { x: clamp(point.x + textSide * 0.45), y: clamp(point.y - (textSide === 0 ? 0.4 : 0.1)) };
}

/** The part of the page that is being read, and how many roles are above the reading line. */
function readSpot(root: HTMLElement): { stop: string; side: Side; place: Place; read: number } | null {
  const line = window.innerHeight * READING_LINE;
  const isRead = (part: Element) => part.getBoundingClientRect().top <= line;
  const parts = [...root.querySelectorAll<HTMLElement>('[data-place]')];
  const part = parts.filter(isRead).at(-1) ?? parts[0];
  if (!part) return null;
  return {
    stop: part.closest('section')?.id ?? '',
    side: part.dataset.side === 'right' ? 'right' : 'left',
    place: toPlace(part.dataset.place ?? ''),
    read: [...root.querySelectorAll('[data-role]')].filter(isRead).length,
  };
}

function toPlace(name: string): Place {
  const [kind, index] = name.split(':');
  switch (kind) {
    case 'seal':
      return { kind, index: Number(index) };
    case 'armour':
      return { kind, worn: 0 };
    case 'about':
    case 'rings':
    case 'study':
    case 'audience':
      return { kind };
    default:
      return { kind: 'opening' };
  }
}

/** A canvas needs the real name of a font, and the font itself, before it can write with it. */
async function loadFont(root: HTMLElement | null, font: string): Promise<string> {
  if (!root) return 'serif';
  const probe = document.createElement('span');
  probe.style.fontFamily = font;
  root.append(probe);
  const { fontFamily } = getComputedStyle(probe);
  probe.remove();
  await document.fonts.load(`500 80px ${fontFamily}`).catch(() => undefined);
  return fontFamily;
}

/** A value that follows only once it has stayed the same for a while. */
function useSettled(value: string, wait: number): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    if (value === settled) return;
    const timer = setTimeout(() => setSettled(value), wait);
    return () => clearTimeout(timer);
  }, [value, settled, wait]);
  return settled;
}

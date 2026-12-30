'use client';

import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';

import { FlatPot } from './flat-pot';
import { Hand, useHand } from './hand';
import type { Making } from './making';
import { FOCUS, TITLE } from './style';
import { toPoint, useStage } from '../three/use-stage';
import { useWorkshop } from './workshop';

/** How often the hand shows what to do, and how long it waits in between. */
const [SHOWS, SHOW_EVERY_MS] = [3, 9000];

/**
 * The wheel, beside the first words of the page. A pot is thrown on it as soon as somebody arrives, and
 * they can shape it. Reading on takes it off the wheel and into the glaze.
 */
export function WheelStage({ children }: { children: ReactNode }) {
  const { clay, studio, studioKey, isEditing } = useWorkshop();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const held = useRef<{ x: number; y: number; side: 'left' | 'right' } | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isTouched, setIsTouched] = useState(false);
  const [isAway, setIsAway] = useState(false);
  const { state, stage } = useStage<Making>({
    canvasRef,
    sceneKey: studioKey,
    isCalm: isEditing,
    create: async () => {
      const { Making } = await import('./making');
      return new Making(clay, studio, setIsReady);
    },
    measure: () => {
      const box = rootRef.current?.getBoundingClientRect();
      if (!box) return 0;
      const run = box.height - window.innerHeight;
      const progress = run < 80 ? 0 : Math.min(1, Math.max(0, -box.top / run));
      if (progress > 0.03 !== isAway) setIsAway(progress > 0.03);
      return progress;
    },
  });

  const { handRef, puppet, isReady: hasHand } = useHand(!isEditing && state === 'drawn');
  const isWaiting = hasHand && isReady && !isTouched && !isAway;

  // Nobody has touched the clay yet: the hand comes by and shows how it gives, a few times.
  useEffect(() => {
    if (!isWaiting) return;
    let shown = 0;
    const show = () => {
      const [act, canvas] = [stage.current?.act, canvasRef.current];
      if (!act || !canvas || held.current || document.hidden || shown >= SHOWS) return;
      shown += 1;
      const toPlace = (at: number, out: number, mood: 'near' | 'press', ms: number) => {
        const { x, y } = act.getSide(at);
        const [across, down] = [(x + 1) / 2 + out, (1 - y) / 2];
        return { x: across * canvas.clientWidth, y: down * canvas.clientHeight, mood, ms };
      };
      void puppet.current?.demonstrate(
        [
          toPlace(0.62, 0.12, 'near', 500),
          toPlace(0.62, 0.005, 'press', 900),
          toPlace(0.42, -0.012, 'press', 900),
          toPlace(0.72, 0.0, 'press', 900),
          toPlace(0.72, 0.12, 'near', 450),
        ],
        1,
        (step) => {
          if (step?.mood === 'press')
            act.brush((step.x / canvas.clientWidth) * 2 - 1.02, 1 - (step.y / canvas.clientHeight) * 2);
          else act.release();
          stage.current?.wake();
        },
      );
    };
    const first = setTimeout(show, 900);
    const again = setInterval(show, SHOW_EVERY_MS);
    return () => {
      clearTimeout(first);
      clearInterval(again);
    };
  }, [isWaiting, puppet, stage]);

  /** Puts the hand where the mouse is, with its fingers towards the pot. */
  function reach(event: PointerEvent<HTMLCanvasElement>, side: 'left' | 'right' | null) {
    if (event.pointerType !== 'mouse') {
      puppet.current?.leave();
      return;
    }
    const canvas = event.currentTarget;
    const box = canvas.getBoundingClientRect();
    canvas.style.cursor = side === null ? '' : hasHand ? 'none' : 'grab';
    if (side === null) puppet.current?.leave();
    else
      puppet.current?.go(
        event.clientX - box.left,
        event.clientY - box.top,
        held.current ? 'press' : 'near',
        side === 'left' ? -1 : 1,
      );
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const act = stage.current?.act;
    if (!act) return;
    const { x, y } = toPoint(event, event.currentTarget);
    if (held.current) {
      act.hold(x, y, x - held.current.x, y - held.current.y);
      held.current = { ...held.current, x, y };
      reach(event, held.current.side);
      if (!isTouched && clay.isTouched) setIsTouched(true);
    } else {
      reach(event, act.brush(x, y));
    }
    stage.current?.wake();
  }

  function release() {
    held.current = null;
    stage.current?.act.release();
    stage.current?.wake();
  }

  return (
    <div ref={rootRef} className="relative @4xl:grid @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.18fr)]">
      <div className="sticky top-[var(--page-top,0px)] z-10 h-[min(56svh,104cqi)] min-h-72 bg-(--plaster) @4xl:order-2 @4xl:h-[calc(100svh-var(--page-top,0px))]">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          onPointerDown={(event) => {
            const point = toPoint(event, event.currentTarget);
            const side = stage.current?.act.brush(point.x, point.y);
            if (!side) return;
            held.current = { ...point, side };
            event.currentTarget.setPointerCapture(event.pointerId);
            reach(event, side);
          }}
          onPointerMove={move}
          onPointerUp={(event) => {
            release();
            move(event);
          }}
          onPointerCancel={release}
          onPointerLeave={() => {
            release();
            puppet.current?.leave();
          }}
          className={`absolute inset-0 size-full touch-pan-y [mask-image:linear-gradient(90deg,transparent,#000_7%)] transition-opacity duration-700 motion-reduce:transition-none ${state === 'drawn' ? '' : 'opacity-0'}`}
        />
        <Hand ref={handRef} className="w-[5.5rem] @4xl:w-28" />
        {state === 'flat' ? <FlatPot glaze={studio.glazes[0].coat} /> : null}
        {isEditing || state !== 'drawn' ? null : (
          <Prompt
            isShown={isReady && !isAway}
            isTouched={isTouched}
            onAgain={() => {
              stage.current?.act.startAgain();
              stage.current?.wake();
              setIsTouched(false);
            }}
          />
        )}
        {/* On a phone the words go under the edge of the table. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[calc(100%-1px)] h-6 bg-linear-to-b from-(--plaster) to-transparent @4xl:hidden"
        />
      </div>
      <div className="px-6 @3xl:px-10 @4xl:order-1 @4xl:pr-0 @6xl:pl-16">{children}</div>
    </div>
  );
}

/** What somebody can do with the clay, and a way back to a new lump once they did it. */
function Prompt({
  isShown,
  isTouched,
  onAgain,
}: {
  isShown: boolean;
  isTouched: boolean;
  onAgain: () => void;
}) {
  return (
    <div
      className={`absolute inset-x-0 bottom-2 flex h-11 items-center justify-center transition-[opacity,visibility] duration-500 in-[[inert]]:hidden motion-reduce:transition-none @4xl:bottom-7 ${isShown ? '' : 'invisible opacity-0'}`}
    >
      {isTouched ? (
        <button
          type="button"
          onClick={onAgain}
          className={`group flex h-11 items-center gap-2.5 rounded-full px-4 text-base ${FOCUS}`}
        >
          <span
            aria-hidden="true"
            className="size-4 rounded-full border-[1.5px] border-current border-r-transparent transition-transform duration-700 ease-out group-hover:rotate-360 motion-reduce:transition-none"
          />
          Start with fresh clay
        </button>
      ) : (
        <p className={`pointer-events-none text-xl ${TITLE}`}>Go on, shape it.</p>
      )}
    </div>
  );
}

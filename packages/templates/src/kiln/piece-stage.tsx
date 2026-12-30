'use client';

import {
  createContext,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react';

import { FlatPot } from './flat-pot';
import { Hand, useHand } from './hand';
import type { Piece } from './piece';
import { readPassage } from './roll';
import { getForm } from './shape';
import { toSeed } from '../seed';
import { toPoint, useStage } from '../three/use-stage';
import { useWorkshop } from './workshop';

type Ring = { lit: number; light: (ring: number) => void };
const RingContext = createContext<Ring>({ lit: -1, light: () => undefined });

/** Ties the rings of one pot to the results next to it: light one, and the other lights up. */
export function PieceProvider({ children }: { children: ReactNode }) {
  const [lit, light] = useState(-1);
  return <RingContext value={{ lit, light }}>{children}</RingContext>;
}

/** Moved further than this, in pixels, a press is a turn and no longer a knock. */
const TAP = 5;

/** Runs once, when most of something has been in view for a moment. */
function useShown(ref: RefObject<HTMLElement | null>, isOn: boolean, run: () => void) {
  const show = useEffectEvent(run);
  useEffect(() => {
    const thing = ref.current;
    if (!thing || !isOn) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const seeing = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (!entry?.isIntersecting) return;
        timer = setTimeout(() => {
          seeing.disconnect();
          show();
        }, 700);
      },
      { threshold: 0.7 },
    );
    seeing.observe(thing);
    return () => {
      clearTimeout(timer);
      seeing.disconnect();
    };
  }, [ref, isOn]);
}

/** One project as a pot that turns slowly. Drag it around, or knock on it. */
export function PieceStage({ id, index, ringCount }: { id: string; index: number; ringCount: number }) {
  const { studio, studioKey, isEditing } = useWorkshop();
  const { lit, light } = useContext(RingContext);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const held = useRef<{ x: number; from: number; isTurn: boolean } | null>(null);
  const glaze = studio.glazes[index % studio.glazes.length] ?? studio.glazes[0];
  const { state, stage } = useStage<Piece>({
    canvasRef,
    sceneKey: `${studioKey}-${index}-${ringCount}`,
    isCalm: isEditing,
    create: async () => {
      const { Piece } = await import('./piece');
      return new Piece({ index, ringCount, glaze, studio, seed: toSeed(id) });
    },
    // The pot itself may stand still while the words next to it go by.
    measure: () => readPassage(canvasRef.current?.closest('article') ?? canvasRef.current),
  });
  const { handRef, puppet, isReady } = useHand(!isEditing && state === 'drawn');
  useShown(canvasRef, isReady && index === 0, () => {
    const box = canvasRef.current;
    if (!box) return;
    const [wide, y] = [box.clientWidth, box.clientHeight * 0.56];
    void puppet.current?.demonstrate(
      [
        { x: wide * 0.64, y, mood: 'turn', ms: 900 },
        { x: wide * 0.64, y, mood: 'grip', ms: 260 },
        { x: wide * 0.36, y, mood: 'grip', ms: 900 },
        { x: wide * 0.36, y, mood: 'turn', ms: 500 },
      ],
      0,
      (step) => {
        if (step?.mood === 'grip' && step.x < wide / 2) stage.current?.act.push(-1);
      },
    );
  });

  /** Puts the hand where the mouse is. A finger needs no picture of a hand. */
  function reach(event: PointerEvent<HTMLCanvasElement>, isOnPot: boolean) {
    if (event.pointerType !== 'mouse') {
      puppet.current?.leave();
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const isHand = isOnPot || held.current !== null;
    event.currentTarget.style.cursor = isHand && isReady ? 'none' : '';
    if (isHand)
      puppet.current?.go(event.clientX - box.left, event.clientY - box.top, held.current ? 'grip' : 'turn');
    else puppet.current?.leave();
  }

  useEffect(() => {
    const current = stage.current;
    if (!current) return;
    current.act.lit = lit;
    current.wake();
  }, [lit, stage]);

  return (
    <div className="relative aspect-square max-h-[74svh] w-full">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        onPointerDown={(event) => {
          held.current = { x: event.clientX, from: event.clientX, isTurn: false };
          event.currentTarget.setPointerCapture(event.pointerId);
          reach(event, true);
        }}
        onPointerMove={(event) => {
          const current = stage.current;
          if (!current) return;
          const press = held.current;
          if (press) {
            if (Math.abs(event.clientX - press.from) > TAP) press.isTurn = true;
            if (press.isTurn) current.act.hold((event.clientX - press.x) / event.currentTarget.clientWidth);
            press.x = event.clientX;
            reach(event, true);
          } else if (event.pointerType === 'mouse') {
            const { x, y } = toPoint(event, event.currentTarget);
            const ring = current.act.find(x, y);
            light(ring ?? -1);
            reach(event, ring !== null);
          }
          current.wake();
        }}
        onPointerUp={(event) => {
          const press = held.current;
          held.current = null;
          stage.current?.act.release();
          if (press && !press.isTurn) {
            const { x, y } = toPoint(event, event.currentTarget);
            const ring = stage.current?.act.find(x, y) ?? null;
            if (ring !== null) stage.current?.act.knock(Math.sign(x) || 1);
            if (event.pointerType !== 'mouse') light(ring ?? -1);
          }
          reach(event, true);
          stage.current?.wake();
        }}
        onPointerCancel={() => {
          held.current = null;
          stage.current?.act.release();
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'mouse' || held.current) return;
          light(-1);
          puppet.current?.leave();
        }}
        className={`absolute inset-0 size-full cursor-grab touch-pan-y transition-opacity duration-700 active:cursor-grabbing motion-reduce:transition-none ${state === 'drawn' ? '' : 'opacity-0'}`}
      />
      <Hand ref={handRef} className="w-[4.75rem]" />
      {state === 'flat' ? <FlatPot curve={getForm(index).curve} glaze={glaze.coat} /> : null}
    </div>
  );
}

/** A result of a project. Pointing at it turns its ring on the pot to gold. */
export function RingPoint({ ring, children }: { ring: number; children: ReactNode }) {
  const { lit, light } = useContext(RingContext);
  return (
    <li
      data-lit={lit === ring || undefined}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') light(ring);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') light(-1);
      }}
      onClick={() => light(ring)}
      className="group/ring group relative py-2.5 pl-11 leading-relaxed text-pretty"
    >
      <span
        aria-hidden="true"
        className="absolute top-[1.05em] left-0 h-3 w-7 rounded-[50%] border-[2.5px] border-[color-mix(in_oklab,var(--ink)_40%,var(--plaster))] transition-[border-color,transform] duration-300 group-data-lit/ring:scale-115 group-data-lit/ring:border-[#c98a1c] motion-reduce:transition-none"
      />
      {children}
    </li>
  );
}

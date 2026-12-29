'use client';

import { useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { useCast } from './cast';
import { FOCUS } from './style';

const FLIGHT_MS = 4200;

/**
 * Once around the character, with a loop, and back to where it took off. In shares of the stage,
 * drawn for a start on the right and mirrored for one on the left.
 */
function toCourse(width: number, height: number, from: { x: number; y: number }): string {
  const isLeft = from.x < width / 2;
  const at = (x: number, y: number) =>
    `${((isLeft ? 1 - x : x) * width).toFixed(1)} ${(y * height).toFixed(1)}`;
  return `M${from.x} ${from.y} C${at(0.72, 0.62)} ${at(0.7, 0.2)} ${at(0.52, 0.16)} C${at(0.34, 0.12)} ${at(0.3, 0.42)} ${at(0.42, 0.42)} C${at(0.52, 0.42)} ${at(0.46, 0.1)} ${at(0.28, 0.16)} C${at(0.02, 0.24)} ${at(0.1, 0.74)} ${at(0.36, 0.7)} C${at(0.6, 0.66)} ${at(0.7, 0.9)} ${from.x} ${from.y}`;
}

/**
 * A paper plane by the goodbye. Send it off and it flies around the character, who watches it
 * all the way, and it lands where it started.
 */
export function Plane({ isStill = false }: { isStill?: boolean }) {
  const shouldReduceMotion = useReducedMotion();
  const { watch } = useCast();
  const skyRef = useRef<SVGSVGElement>(null);
  const courseRef = useRef<SVGPathElement>(null);
  const homeRef = useRef<HTMLButtonElement>(null);
  const planeRef = useRef<HTMLSpanElement>(null);
  const [isFlying, setIsFlying] = useState(false);

  useEffect(() => {
    const [sky, course, home, plane] = [skyRef.current, courseRef.current, homeRef.current, planeRef.current];
    if (!isFlying || !sky || !course || !home || !plane) return;
    const box = sky.getBoundingClientRect();
    const start = home.getBoundingClientRect();
    const from = { x: start.left - box.left + start.width / 2, y: start.top - box.top + start.height / 2 };
    course.setAttribute('d', toCourse(box.width, box.height, from));
    const long = course.getTotalLength();
    course.style.strokeDasharray = '2 11';
    let frame = 0;
    let begin = 0;
    function fly(now: number) {
      begin ||= now;
      const at = Math.min(1, (now - begin) / FLIGHT_MS);
      const gone = long * (at < 0.5 ? 2 * at * at : 1 - (-2 * at + 2) ** 2 / 2);
      if (!course || !plane || !sky) return;
      const here = course.getPointAtLength(gone);
      const ahead = course.getPointAtLength(Math.min(long, gone + 2));
      const angle = at >= 1 ? 0 : (Math.atan2(ahead.y - here.y, ahead.x - here.x) * 180) / Math.PI + 38;
      plane.style.transform = `translate(${here.x - from.x}px, ${here.y - from.y}px) rotate(${angle}deg)`;
      course.style.opacity = String(Math.min(1, at * 6, (1 - at) * 4) * 0.7);
      // The dotted line exists only behind the plane.
      course.style.clipPath = 'none';
      course.style.strokeDashoffset = '0';
      course.setAttribute('pathLength', String(long));
      course.style.strokeDasharray = trail(gone, long);
      const now3 = sky.getBoundingClientRect();
      watch({ x: now3.left + here.x, y: now3.top + here.y });
      if (at < 1) frame = requestAnimationFrame(fly);
      else {
        plane.style.transform = '';
        watch(null);
        setIsFlying(false);
      }
    }
    frame = requestAnimationFrame(fly);
    return () => {
      cancelAnimationFrame(frame);
      watch(null);
    };
  }, [isFlying, watch]);

  return (
    <>
      <svg
        ref={skyRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-2 size-full ${isFlying ? '' : 'invisible'}`}
      >
        <path ref={courseRef} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <button
        ref={homeRef}
        type="button"
        disabled={isStill}
        aria-disabled={isFlying || undefined}
        aria-label="Send the paper plane off"
        onClick={() => (shouldReduceMotion ? undefined : setIsFlying(true))}
        className={`absolute right-4 bottom-[calc(var(--tall)*0.72)] z-3 block w-16 cursor-pointer rounded-xl disabled:cursor-default aria-disabled:cursor-default @4xl:right-auto @4xl:bottom-[46%] @4xl:left-[3cqi] @4xl:w-20 ${FOCUS}`}
      >
        <span ref={planeRef} className="block">
          <svg
            viewBox="0 0 80 64"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={`block w-full overflow-visible transition-transform duration-300 ease-out motion-reduce:transition-none ${isFlying ? '' : 'hover:-translate-y-1 hover:-rotate-6'}`}
          >
            <path d="M75 4 4 27l19 9L75 4Z" fill="var(--t-accent)" />
            <path d="M75 4 23 36l3 22L75 4Z" className="fill-[oklch(0.185_0.006_70)]" />
            <path d="M75 4 33 41l21 13L75 4Z" fill="var(--t-accent)" />
            <path d="m26 58 11-14" />
          </svg>
        </span>
      </button>
    </>
  );
}

/** Dots as far as the plane has come, the last stretch only, and nothing after that. */
function trail(gone: number, long: number): string {
  const shown = Math.min(gone, long * 0.3);
  const dots = Math.floor(shown / 13);
  return `0 ${(gone - dots * 13).toFixed(1)} ${'2 11 '.repeat(dots)}0 ${(long * 2).toFixed(0)}`;
}

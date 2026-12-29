'use client';

import { type AnimationPlaybackControls, useAnimate, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { FAINT, LINE, SERIF } from './style';

/**
 * A slow ribbon of every skill, drifting across the page between sections. It slows to a
 * crawl under the pointer so a word can be read, and a button holds it still. Decorative: the same skills are listed in
 * full above it, so it is hidden from screen readers. Still for reduced motion.
 */
export function SkillMarquee({ words }: { words: string[] }) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const isInView = useInView(scope);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion !== false || !scope.current || words.length === 0) return;
    controls.current = animate(
      scope.current,
      { x: ['0%', '-50%'] },
      { duration: Math.max(24, words.length * 3.2), ease: 'linear', repeat: Infinity },
    );
    return () => controls.current?.stop();
  }, [animate, scope, prefersReducedMotion, words.length]);

  useEffect(() => {
    if (isPaused || !isInView) controls.current?.pause();
    else controls.current?.play();
  }, [isPaused, isInView]);

  function setSpeed(speed: number) {
    if (controls.current) controls.current.speed = speed;
  }

  if (words.length === 0) return null;
  const line = words.map((word, index) => (
    <span key={index} className="flex items-center gap-6">
      <span>{word}</span>
      <span className={`font-sans text-[0.6rem] ${FAINT}`}>&#10022;</span>
    </span>
  ));

  return (
    <div className="flex items-center gap-2">
      <div
        aria-hidden="true"
        onPointerEnter={() => setSpeed(0.15)}
        onPointerLeave={() => setSpeed(1)}
        className={`min-w-0 flex-1 overflow-hidden border-y [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)] py-4 ${LINE}`}
      >
        <div
          ref={scope}
          className={`flex w-max gap-6 pr-6 ${SERIF} text-2xl whitespace-nowrap italic [&>*]:shrink-0`}
        >
          {line}
          {line}
        </div>
      </div>
      <button
        type="button"
        aria-label="Pause the moving words"
        aria-pressed={isPaused}
        onClick={() => setIsPaused(!isPaused)}
        className={`flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:text-current focus-visible:outline-2 focus-visible:outline-(--t-accent) motion-reduce:hidden ${FAINT}`}
      >
        <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 fill-current">
          <path d={isPaused ? 'M3 1l8 5-8 5Z' : 'M2.500 1h2.500v10H2.500ZM7 1h2.500v10H7Z'} />
        </svg>
      </button>
    </div>
  );
}

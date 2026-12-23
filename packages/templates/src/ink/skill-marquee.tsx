'use client';

import { type AnimationPlaybackControls, useAnimate, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';

import { FAINT, LINE, SERIF } from './style';

/**
 * A slow ribbon of every skill, drifting across the page between sections. It slows to a
 * crawl under the pointer so a word can be read. Decorative: the same skills are listed in
 * full above it, so it is hidden from screen readers. Still for reduced motion.
 */
export function SkillMarquee({ words }: { words: string[] }) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion !== false || !scope.current || words.length === 0) return;
    controls.current = animate(
      scope.current,
      { x: ['0%', '-50%'] },
      { duration: Math.max(24, words.length * 3.2), ease: 'linear', repeat: Infinity },
    );
    return () => controls.current?.stop();
  }, [animate, scope, prefersReducedMotion, words.length]);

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
    <div
      aria-hidden="true"
      onPointerEnter={() => setSpeed(0.15)}
      onPointerLeave={() => setSpeed(1)}
      className={`overflow-hidden border-y [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)] py-4 ${LINE}`}
    >
      <div
        ref={scope}
        className={`flex w-max gap-6 pr-6 ${SERIF} text-2xl whitespace-nowrap italic [&>*]:shrink-0`}
      >
        {line}
        {line}
      </div>
    </div>
  );
}

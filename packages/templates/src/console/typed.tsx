'use client';

import { animate, motion, steps, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { type ReactNode, useEffect, useRef } from 'react';

import { DIM, RULE } from './style';

type TypedProps = { id: string; command: string; isStill: boolean; children: ReactNode };

/** Seconds for one letter of a command. */
const LETTER = 0.035;
const SHUT = 'inset(0 100% 0 0)';
const UNPRINTED = 'inset(0 -2rem 100% -2rem)';

/**
 * A command and what it printed. Further down the page the command is typed when it comes into
 * view, and its output follows. All of it is in the page from the start: what is already on
 * screen, and everything without JavaScript, is simply there.
 */
export function Typed({ id, command, isStill, children }: TypedProps) {
  const ref = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const output = useRef<HTMLDivElement>(null);
  const isCalm = useReducedMotion();

  useEffect(() => {
    const [root, typed, printed] = [ref.current, line.current, output.current];
    if (!root || !typed || !printed || isStill || isCalm || root.closest('[inert]')) return;
    if (root.getBoundingClientRect().top < window.innerHeight) return;
    // A clip left behind would cut the ring around a focused field.
    const show = () => {
      typed.style.removeProperty('clip-path');
      printed.style.removeProperty('clip-path');
    };
    typed.style.clipPath = SHUT;
    printed.style.clipPath = UNPRINTED;
    const running: { stop: () => void }[] = [];
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const duration = command.length * LETTER;
        const typing = animate(
          typed,
          { clipPath: [SHUT, 'inset(0 0% 0 0)'] },
          { duration, ease: steps(command.length) },
        );
        const printing = animate(
          printed,
          { clipPath: [UNPRINTED, 'inset(0 -2rem 0% -2rem)'] },
          { delay: duration + 0.1, duration: 0.4, ease: steps(10) },
        );
        running.push(typing, printing);
        void printing.then(show);
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    observer.observe(root);
    // Somebody who tabs ahead must see where they are.
    root.addEventListener('focusin', show, { once: true });
    window.addEventListener('beforeprint', show);
    return () => {
      observer.disconnect();
      running.forEach((playback) => playback.stop());
      root.removeEventListener('focusin', show);
      window.removeEventListener('beforeprint', show);
      show();
    };
  }, [command, isStill, isCalm]);

  return (
    <div ref={ref}>
      <h2 id={`${id}-title`} className={`font-normal ${DIM}`}>
        <span className="text-(--t-accent-text)">$</span>{' '}
        <span ref={line} className="inline-block">
          {command}
        </span>
      </h2>
      <div ref={output} className="mt-5">
        {children}
      </div>
    </div>
  );
}

/** The line a career runs along. It fills as far as it has been read. */
export function LogLine() {
  const ref = useRef<HTMLSpanElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.7', 'end 0.55'] });
  const scaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <span ref={ref} aria-hidden="true" className={`absolute inset-y-0 left-0 border-l ${RULE}`}>
      <motion.span
        style={{ scaleY }}
        className="absolute inset-y-0 -left-px w-px origin-top bg-(--t-accent)"
      />
    </span>
  );
}

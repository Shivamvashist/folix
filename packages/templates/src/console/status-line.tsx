'use client';

import { motion, useScroll } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { DIM, RULE } from './style';

type StatusLineProps = {
  mode: 'normal' | 'insert' | 'grep' | 'folded';
  text: string | null;
  root: { current: HTMLElement | null };
};

/** The last line of the window: what it is doing, and how much of it has been read. In a preview, which
 * does not scroll, it stays at the end of the page. */
export function StatusLine({ mode, text, root }: StatusLineProps) {
  const { scrollYProgress } = useScroll({ target: root, offset: ['start start', 'end end'] });
  const percent = useRef<HTMLSpanElement>(null);
  const [matches, setMatches] = useState(0);

  useEffect(() => {
    const write = (at: number) => {
      if (percent.current) percent.current.textContent = `${Math.round(Math.min(1, Math.max(0, at)) * 100)}%`;
    };
    write(scrollYProgress.get());
    return scrollYProgress.on('change', write);
  }, [scrollYProgress]);

  useEffect(() => {
    if (!text) return;
    const all = root.current?.querySelectorAll<HTMLElement>('[data-tool]') ?? [];
    setMatches([...all].filter((element) => element.dataset.tool === text).length);
  }, [text, root]);

  return (
    <div
      aria-hidden="true"
      className={`sticky bottom-0 z-10 flex h-8 items-center gap-3 border-t bg-[oklch(0.2_0.012_250)] pr-4 text-xs in-[[inert]]:static ${RULE} ${DIM}`}
    >
      <span
        className={`flex h-full items-center px-3 font-medium uppercase transition-colors duration-200 ${mode === 'normal' || mode === 'folded' ? 'bg-white/10 text-white' : 'bg-(--t-accent) text-(--t-on-accent)'}`}
      >
        {mode}
      </span>
      <span className="min-w-0 flex-1 truncate">
        {text ? `${text}: ${matches} ${matches === 1 ? 'match' : 'matches'}` : ''}
      </span>
      <span className="h-1 w-16 overflow-hidden rounded-full bg-white/10">
        <motion.span
          style={{ scaleX: scrollYProgress }}
          className="block h-full origin-left rounded-full bg-(--t-accent)"
        />
      </span>
      <span ref={percent} className="w-9 text-right tabular-nums" />
    </div>
  );
}

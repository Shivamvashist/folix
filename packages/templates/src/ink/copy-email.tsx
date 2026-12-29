'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { CAPS, MUTED, SERIF } from './style';

const SPLASH = [0, 52, 118, 180, 236, 300];

/**
 * The email, written large, and a small button that copies it. A copy leaves a brief splash
 * of ink in the accent and says so, for sight and for screen readers. When the clipboard is
 * not available the button opens the mail app instead.
 */
export function CopyEmail({ email, mailto }: { email: string; mailto: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setState('copied');
    } catch {
      setState('failed');
      window.location.href = mailto;
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 2200);
  }

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <a
        href={mailto}
        data-ink="write"
        className={`${SERIF} text-[clamp(1.5rem,4.5cqi,2.25rem)] break-all italic underline decoration-(--t-accent) decoration-2 underline-offset-[0.3em] transition-[text-underline-offset] duration-300 hover:underline-offset-[0.45em]`}
      >
        {email}
      </a>
      <button
        type="button"
        data-ink="copy"
        onClick={copy}
        className={`relative rounded-full border border-current/25 px-3.5 py-1.5 ${CAPS} ${MUTED} transition-colors hover:border-current hover:text-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--t-accent)`}
      >
        <AnimatePresence>
          {state === 'copied'
            ? SPLASH.map((angle) => (
                <motion.span
                  key={angle}
                  aria-hidden="true"
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  animate={{
                    x: Math.cos((angle * Math.PI) / 180) * 26,
                    y: Math.sin((angle * Math.PI) / 180) * 18,
                    scale: 0,
                    opacity: 0,
                  }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute top-1/2 left-1/2 size-1.5 rounded-full bg-(--t-accent)"
                />
              ))
            : null}
        </AnimatePresence>
        <span aria-live="polite">{state === 'copied' ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
  );
}

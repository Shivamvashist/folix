'use client';

import { Lock } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

const TURN_MS = 2600;

/** The address bar of a browser: the free address is wiped away, and their own stands there. */
export function AddressScene({ slug }: { slug: string }) {
  const shouldReduceMotion = useReducedMotion();
  const [isOwn, setIsOwn] = useState(true);
  useEffect(() => {
    if (shouldReduceMotion) return;
    const timer = setInterval(() => setIsOwn((own) => !own), TURN_MS);
    return () => clearInterval(timer);
  }, [shouldReduceMotion]);
  const shown = isOwn ? `${slug}.com` : `folix/${slug}`;

  return (
    <div className="absolute inset-0 grid place-items-center px-[7cqw]">
      <div className="w-full max-w-md overflow-hidden rounded-t-2xl border border-b-0 border-pass-foreground/15 bg-pass-raised">
        <div className="flex items-center gap-3 p-3">
          <span className="flex gap-1.5">
            {[0, 1, 2].map((dot) => (
              <span key={dot} className="size-2 rounded-full bg-pass-foreground/20" />
            ))}
          </span>
          <span className="relative flex h-10 min-w-0 flex-1 items-center gap-2.5 overflow-hidden rounded-full bg-pass px-4">
            <Lock className="size-3.5 shrink-0 text-pass-muted" />
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={shown}
                initial={shouldReduceMotion ? false : { clipPath: 'inset(0 100% 0 0)' }}
                animate={{ clipPath: 'inset(0 0% 0 0)' }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="truncate font-mono text-[max(0.95rem,4cqw)]"
              >
                {shown}
              </motion.span>
            </AnimatePresence>
            <motion.span
              animate={{ scaleX: isOwn ? 1 : 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="foil absolute inset-x-0 bottom-0 h-[3px] origin-left"
            />
          </span>
        </div>
        <div className="space-y-2.5 px-5 pt-3 pb-8">
          <span className="block h-4 w-2/5 rounded-full bg-pass-foreground/25" />
          <span className="block h-2 w-4/5 rounded-full bg-pass-foreground/12" />
          <span className="block h-2 w-3/5 rounded-full bg-pass-foreground/12" />
        </div>
      </div>
    </div>
  );
}

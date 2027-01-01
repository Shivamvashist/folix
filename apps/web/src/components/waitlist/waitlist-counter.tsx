import { useInView } from 'motion/react';
import { useRef } from 'react';

import { WAITLIST } from '@/content/waitlist';
import { cn } from '@/lib/utils';

const { counter } = WAITLIST;
/** As many wheels as a small machine has. More appear when they are needed. */
const WHEELS = 4;
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * The counter on the machine: how many people are on the list. Its wheels turn when it comes into view,
 * and once more when the sheet goes in.
 */
export function WaitlistCounter({ count }: { count: number | null }) {
  const element = useRef<HTMLDivElement>(null);
  const isSeen = useInView(element, { once: true, amount: 1 });
  const digits = [...String(count ?? 0).padStart(WHEELS, '0')].map(Number);

  return (
    <div ref={element} className="relative flex items-center justify-between gap-3 px-1">
      <p className="text-left text-sm font-medium" aria-hidden="true">
        {count === 0 ? counter.nobody : counter.label}
      </p>
      <p className="sr-only">{count === null ? '' : counter.spoken(count)}</p>
      <div
        aria-hidden="true"
        className="flex gap-0.5 font-mono text-lg leading-none font-medium tabular-nums"
      >
        {digits.map((digit, index) => (
          <span
            // Counted from the right, so a wheel stays itself when another one joins on the left.
            key={digits.length - index}
            className="relative h-8 w-6 overflow-hidden rounded-sm bg-brand-foreground text-brand"
          >
            <span
              className={cn(
                'absolute inset-x-0 top-0 transition-[translate,opacity] duration-1000 ease-out-expo motion-reduce:transition-none',
                count === null && 'opacity-0',
              )}
              style={{
                translate: `0 ${(isSeen ? digit : 0) * -2}rem`,
                transitionDelay: `${(digits.length - index - 1) * 60}ms`,
              }}
            >
              {DIGITS.map((value) => (
                <span key={value} className="flex h-8 items-center justify-center">
                  {value}
                </span>
              ))}
            </span>
            {/* The wheel is round: darker where it turns away. */}
            <span className="absolute inset-0 bg-linear-to-b from-brand-foreground/70 via-transparent to-brand-foreground/70" />
          </span>
        ))}
      </div>
    </div>
  );
}

'use client';

import { toHostname } from '@folix/schema';
import { Lock, LockOpen } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { cn } from '@/lib/utils';

type DomainBarProps = { name: string; step: 'name' | 'pending' | 'live' };

/** The top of a browser with the domain in it. The lock shuts once the name is one, and turns to foil when live. */
export function DomainBar({ name, step }: DomainBarProps) {
  const shouldReduceMotion = useReducedMotion();
  const isName = toHostname(name) !== null;
  const isLive = step === 'live';
  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden bg-pass px-5 pt-16 text-pass-foreground sm:px-8 sm:pt-10"
    >
      <div className="mx-auto max-w-md overflow-hidden rounded-t-2xl border border-b-0 border-pass-foreground/15 bg-pass-raised">
        <div className="flex items-center gap-3 p-3">
          <span className="flex gap-1.5">
            {[0, 1, 2].map((dot) => (
              <span key={dot} className="size-2 rounded-full bg-pass-foreground/25" />
            ))}
          </span>
          <span className="relative flex h-9 min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-full bg-pass px-3.5 font-mono text-sm">
            <span
              className={cn(
                'grid size-4 shrink-0 place-items-center transition-colors duration-300',
                isLive ? 'text-brand' : 'text-pass-muted',
              )}
            >
              {isName ? <Lock className="size-3.5" /> : <LockOpen className="size-3.5" />}
            </span>
            <span className={cn('truncate', !name && 'text-pass-muted')}>{name || 'your-name.com'}</span>
            {/* A thin line runs along while we wait, as in a browser that is loading. */}
            {step === 'pending' ? (
              <span className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden">
                <span className="block h-full w-1/3 rounded-full bg-pass-foreground/50 motion-safe:animate-loading-line" />
              </span>
            ) : null}
          </span>
        </div>
        <div className="relative space-y-2.5 px-5 pt-3 pb-5">
          {['w-2/5 h-4', 'w-4/5 h-2', 'w-3/5 h-2'].map((size, index) => (
            <motion.span
              key={size}
              initial={false}
              animate={{ opacity: isLive ? 1 : 0.25, x: isLive || shouldReduceMotion ? 0 : -6 }}
              transition={{ duration: 0.6, delay: isLive ? 0.15 + index * 0.12 : 0, ease: [0.16, 1, 0.3, 1] }}
              className={cn('block rounded-full bg-pass-foreground/45', size)}
            />
          ))}
        </div>
      </div>
      <span
        className={cn('absolute inset-x-0 bottom-0 h-1.5', isLive ? 'foil foil-light' : 'bg-pass-raised')}
      />
    </div>
  );
}

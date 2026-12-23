'use client';

import NumberFlow from '@number-flow/react';
import { useEffect, useState } from 'react';

import { DISPLAY, FAINT, GLOW, HUD } from './style';

/**
 * Counters in the profile panel: missions, roles, skills. They count up from zero once the page
 * is live (the server renders the real number, so nothing is ever wrong, only still).
 */
export function Readouts({ items }: { items: { label: string; value: number }[] }) {
  const [isLive, setLive] = useState(false);
  useEffect(() => setLive(true), []);
  return (
    <dl className="grid grid-cols-3 gap-3">
      {items.map((item) => (
        <div key={item.label} className="border-l border-(--t-accent)/40 pl-3">
          <dt className={`${HUD} ${FAINT}`}>{item.label}</dt>
          <dd className={`${DISPLAY} mt-1 text-3xl font-semibold tabular-nums ${GLOW}`}>
            {isLive ? (
              <NumberFlow value={item.value} format={{ minimumIntegerDigits: 2 }} />
            ) : (
              String(item.value).padStart(2, '0')
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function formatUtc(date: Date): string {
  return date.toISOString().slice(11, 19);
}

/** A ticking UTC clock for the status bar. Dashes until the page is live, so markup matches. */
export function UtcClock() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    setNow(formatUtc(new Date()));
    const timer = setInterval(() => setNow(formatUtc(new Date())), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <span className="tabular-nums" suppressHydrationWarning>
      UTC {now ?? '--:--:--'}
    </span>
  );
}

/** Five signal bars that rise and fall out of step, as if a link were live. */
export function SignalBars() {
  return (
    <span aria-hidden="true" className="flex h-3 items-end gap-0.5">
      {[0.4, 0.7, 0.55, 0.9, 0.65].map((height, index) => (
        <span
          key={index}
          className="w-0.5 origin-bottom animate-pulse bg-(--t-accent) motion-reduce:animate-none"
          style={{ height: `${height * 100}%`, animationDelay: `${index * 180}ms` }}
        />
      ))}
    </span>
  );
}

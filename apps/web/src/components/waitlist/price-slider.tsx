'use client';

import { WAITLIST_LIMITS, WAITLIST_PRICES } from '@folix/schema';
import { useId, useRef } from 'react';

import { WAITLIST } from '@/content/waitlist';
import { cn } from '@/lib/utils';

/**
 * The thumb waits beside the scale, where it means no answer. Zero rupees is this many stops away, far
 * enough that a slip of the hand is not an answer.
 */
const PARKED = 0;
const ZERO = 4;
const LAST = ZERO + WAITLIST_PRICES.length - 1;
const MARKS = [0, 250, 500, WAITLIST_LIMITS.priceMax];

const RUPEES = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const toStop = (price: number | null) => (price === null ? PARKED : WAITLIST_PRICES.indexOf(price) + ZERO);
/** In the gap it goes to the nearer side. */
const toPrice = (stop: number) =>
  stop <= ZERO / 2 ? null : (WAITLIST_PRICES[Math.max(stop - ZERO, 0)] ?? null);
/** Where the middle of the thumb is at a stop. It is 1.75rem wide and never leaves the track. */
const toLeft = (stop: number) => `calc(0.875rem + ${stop / LAST} * (100% - 1.75rem))`;

/** The end of the scale stands for everything above it too. */
const toWords = (price: number) => `${RUPEES.format(price)}${price === WAITLIST_LIMITS.priceMax ? '+' : ''}`;

type PriceSliderProps = {
  /** In rupees a month. Null until the question is answered: an untouched slider says nothing. */
  value: number | null;
  onChange: (value: number | null) => void;
};

/**
 * A price on a scale that gets coarser as it rises. Left alone it has no value, not zero: the thumb
 * waits beside the scale, hollow, and can go back there.
 */
export function PriceSlider({ value, onChange }: PriceSliderProps) {
  const id = useId();
  const { form } = WAITLIST;
  /** The answer before a finger came down. Scrolling over the slider must not leave one behind. */
  const before = useRef<number | null>(null);
  const stop = toStop(value);
  const words = value === null ? form.noPrice : toWords(value);

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <label htmlFor={id} className="text-sm font-medium">
            {form.price}
          </label>
          <p id={`${id}-hint`} className="mt-0.5 text-sm text-muted-foreground">
            {form.priceHint}
          </p>
        </div>
        <div className="relative shrink-0 text-right">
          <p
            aria-hidden="true"
            className={cn(
              'leading-none tabular-nums',
              value === null
                ? 'pt-1 text-sm text-muted-foreground'
                : 'font-display text-2xl font-semibold tracking-tight',
            )}
          >
            {words}
          </p>
          {value === null ? null : (
            <button
              type="button"
              onClick={() => {
                onChange(null);
                document.getElementById(id)?.focus({ preventScroll: true });
              }}
              className="absolute top-full right-0 rounded-sm py-1 text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {form.clearPrice}
            </button>
          )}
        </div>
      </div>

      <div className="relative mt-3 h-11">
        <span
          aria-hidden="true"
          className="absolute top-1/2 right-3.5 h-1.5 -translate-y-1/2 rounded-full bg-muted"
          style={{ left: toLeft(ZERO) }}
        />
        <span
          aria-hidden="true"
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand"
          style={{
            left: toLeft(ZERO),
            width: `calc(${Math.max(stop - ZERO, 0) / LAST} * (100% - 1.75rem))`,
          }}
        />
        <input
          id={id}
          type="range"
          min={PARKED}
          max={LAST}
          step={1}
          value={stop}
          aria-describedby={`${id}-hint`}
          aria-valuetext={value === null ? words : `${words} ${form.perMonth}`}
          onKeyDown={(event) => {
            // One press of an arrow crosses the gap.
            const isUp = event.key === 'ArrowRight' || event.key === 'ArrowUp';
            const isDown = event.key === 'ArrowLeft' || event.key === 'ArrowDown';
            if (!(value === null && isUp) && !(value === 0 && isDown)) return;
            event.preventDefault();
            onChange(isUp ? 0 : null);
          }}
          onPointerDown={() => (before.current = value)}
          onPointerCancel={() => onChange(before.current)}
          onChange={(event) => onChange(toPrice(event.target.valueAsNumber))}
          className="peer absolute inset-0 size-full cursor-grab touch-pan-y appearance-none bg-transparent opacity-0 active:cursor-grabbing [&::-moz-range-thumb]:size-7 [&::-moz-range-thumb]:border-0 [&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:appearance-none"
        />
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-1/2 size-7 -translate-1/2 rounded-full border-2 transition-[background-color,border-color,scale] duration-200 peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-active:scale-110',
            value === null
              ? 'border-dashed border-muted-foreground/60 bg-card'
              : 'border-foreground bg-foreground shadow-soft',
          )}
          style={{ left: toLeft(stop) }}
        />
      </div>

      <div className="relative h-5 font-mono text-xs text-muted-foreground">
        {MARKS.map((mark) => (
          <span
            key={mark}
            aria-hidden="true"
            className={cn(
              'absolute -translate-x-1/2',
              mark === WAITLIST_LIMITS.priceMax && 'right-0 translate-x-0',
            )}
            style={mark === WAITLIST_LIMITS.priceMax ? undefined : { left: toLeft(toStop(mark)) }}
          >
            {toWords(mark)}
          </span>
        ))}
      </div>
    </div>
  );
}

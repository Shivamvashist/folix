'use client';

import { Send } from 'lucide-react';
import type { PointerEvent, Ref } from 'react';

import { cn } from '@/lib/utils';

type LaunchKeyProps = {
  ref?: Ref<HTMLButtonElement>;
  /** There is an address to send the page to: the key wakes up. */
  isReady: boolean;
  /** Pressed, and the page is on its way: the key closes to a ring that fills. */
  isSending: boolean;
  /** It did not work: the key shakes its head. */
  hasFailed: boolean;
};

/** How far the key leans towards the pointer, in degrees. */
const LEAN = { x: 9, y: 5 };

function lean(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const { currentTarget: key, clientX, clientY } = event;
  const box = key.getBoundingClientRect();
  const [x, y] = [(clientX - box.left) / box.width, (clientY - box.top) / box.height];
  key.style.setProperty('--lean-y', `${(x - 0.5) * LEAN.x}deg`);
  key.style.setProperty('--lean-x', `${(0.5 - y) * LEAN.y * 2}deg`);
  key.style.setProperty('--glow-x', `${x * 100}%`);
  key.style.setProperty('--glow-y', `${y * 100}%`);
}

function straighten(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty('--lean-x');
  event.currentTarget.style.removeProperty('--lean-y');
}

/**
 * The key that puts a page on the internet for the first time. Asleep until there is an address, then ink
 * runs through it and a light goes round its edge. It leans towards the pointer, travels when it is
 * pressed, and closes to a ring while the page is on its way. All of it is CSS, so it stays smooth while
 * the page behind it is busy.
 */
export function LaunchKey({ ref, isReady, isSending, hasFailed }: LaunchKeyProps) {
  const isAwake = isReady || isSending;

  return (
    <button
      ref={ref}
      type="submit"
      disabled={!isAwake}
      aria-disabled={isSending || undefined}
      aria-busy={isSending || undefined}
      data-awake={isAwake || undefined}
      data-sending={isSending || undefined}
      onPointerMove={lean}
      onPointerLeave={straighten}
      className={cn(
        'group relative mx-auto block h-22 w-full max-w-88 rounded-full outline-none select-none [perspective:40rem] focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-8 focus-visible:ring-offset-background disabled:cursor-not-allowed sm:h-24 short:h-18',
        'transition-[max-width] duration-500 ease-out-expo data-sending:max-w-22 sm:data-sending:max-w-24 short:data-sending:max-w-18',
        hasFailed && 'motion-safe:animate-shake',
      )}
    >
      {/* Its light on the floor. */}
      <span
        aria-hidden="true"
        className="absolute inset-x-6 -bottom-5 h-16 rounded-full bg-brand opacity-0 blur-2xl transition-opacity duration-700 group-data-awake:opacity-45 motion-safe:group-data-awake:animate-breathe"
      />

      <span className="absolute inset-0 block transform-[rotateX(var(--lean-x,0deg))_rotateY(var(--lean-y,0deg))] transition-transform duration-300 ease-out">
        {/* The light that goes round the edge. */}
        <span
          aria-hidden="true"
          className="absolute -inset-1 overflow-hidden rounded-full opacity-0 transition-opacity duration-500 group-data-awake:opacity-100 group-data-sending:opacity-0"
        >
          <span className="absolute top-1/2 left-1/2 aspect-square w-[110%] -translate-1/2">
            <span className="block size-full bg-[conic-gradient(transparent_0_62%,var(--color-brand)_84%,var(--color-foreground)_92%,transparent_93%)] motion-safe:animate-[spin_3.2s_linear_infinite]" />
          </span>
        </span>

        {/* The side of the key, in shade. */}
        <span
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden rounded-full bg-secondary transition-colors duration-500 group-data-awake:bg-brand"
        >
          <span className="absolute inset-0 rounded-full bg-background/50" />
        </span>

        {/* The top of the key. */}
        <span className="absolute inset-x-0 top-0 bottom-2.5 block overflow-hidden rounded-full border border-border bg-card transition-[translate,border-color] duration-200 ease-out group-active:translate-y-2 group-enabled:group-hover:-translate-y-0.5 group-enabled:group-active:translate-y-2 group-data-awake:border-transparent group-data-sending:translate-y-2 group-data-sending:group-hover:translate-y-2">
          <span
            aria-hidden="true"
            className="absolute inset-0 origin-left scale-x-0 bg-brand transition-transform duration-700 ease-out-expo group-data-awake:scale-x-100"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(9rem_circle_at_var(--glow-x,50%)_var(--glow-y,0%),white,transparent)] opacity-0 transition-opacity duration-300 group-data-awake:opacity-30 group-data-awake:group-hover:opacity-60 group-data-sending:opacity-0"
          />
          <span className="absolute inset-0 flex items-center justify-center gap-4 text-muted-foreground transition-colors duration-500 group-data-awake:text-brand-foreground">
            <span className="transition-transform duration-500 ease-out-expo group-enabled:group-hover:translate-x-1 group-enabled:group-hover:-translate-y-0.5 group-data-sending:translate-x-0">
              <Send
                aria-hidden="true"
                strokeWidth={1.75}
                className="size-7 motion-safe:group-data-sending:animate-bob"
              />
            </span>
            <span className="font-display text-3xl font-semibold tracking-tight whitespace-nowrap transition-opacity duration-150 group-data-sending:sr-only sm:text-4xl">
              {isSending ? 'Publishing' : 'Publish'}
            </span>
          </span>
        </span>
      </span>

      {isSending ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          // Once the key has closed around it.
          className="absolute -inset-3 size-[calc(100%+1.5rem)] -rotate-90 animate-in text-brand delay-300 duration-300 fill-mode-backwards fade-in"
        >
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="2.5"
          />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            className="animate-ring"
          />
        </svg>
      ) : null}
    </button>
  );
}

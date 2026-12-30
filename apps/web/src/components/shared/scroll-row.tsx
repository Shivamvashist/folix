'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

type ScrollRowProps = {
  children: ReactNode;
  /** What is in the row, for the names of its buttons, such as "templates". */
  label: string;
  /** Changes when another item becomes the current one (`aria-current`), which is then brought to the middle. */
  current?: string;
  className?: string;
};

/** How much of the row one press moves, so the last item of the view before is still in sight. */
const STEP = 0.75;

/**
 * A row that is longer than its box. It fades out only where there is more, and has a button there, so
 * nobody needs a touchpad or a touch screen to reach the end.
 */
export function ScrollRow({ children, label, current, className }: ScrollRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ before: false, after: false });

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const measure = () => {
      const before = row.scrollLeft > 4;
      const after = row.scrollLeft < row.scrollWidth - row.clientWidth - 4;
      setMore((last) => (last.before === before && last.after === after ? last : { before, after }));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    if (row.firstElementChild) observer.observe(row.firstElementChild);
    row.addEventListener('scroll', measure, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener('scroll', measure);
    };
  }, []);

  useEffect(() => {
    const row = rowRef.current;
    const item = row?.querySelector<HTMLElement>('[aria-current="page"], [aria-checked="true"]');
    if (!row || !item) return;
    const [view, box] = [row.getBoundingClientRect(), item.getBoundingClientRect()];
    row.scrollLeft += box.left + box.width / 2 - (view.left + view.width / 2);
  }, [current]);

  function move(by: 1 | -1) {
    const row = rowRef.current;
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row?.scrollBy({ left: by * row.clientWidth * STEP, behavior: isStill ? 'instant' : 'smooth' });
  }

  return (
    <div className={cn('relative min-w-0', className)}>
      <div
        ref={rowRef}
        className={cn(
          'relative [scrollbar-width:none] overflow-x-auto overscroll-x-contain',
          // The row fades out under the button, on the sides where there is more.
          '[mask-image:linear-gradient(90deg,transparent_var(--before-from),black_var(--before),black_calc(100%-var(--after)),transparent_calc(100%-var(--after-from)))]',
          more.before ? '[--before-from:2.25rem] [--before:4.5rem]' : '[--before-from:-1px] [--before:0px]',
          more.after ? '[--after-from:2.25rem] [--after:4.5rem]' : '[--after-from:-1px] [--after:0px]',
        )}
      >
        {children}
      </div>
      <RowButton side="before" isShown={more.before} label={`Earlier ${label}`} onPress={() => move(-1)} />
      <RowButton side="after" isShown={more.after} label={`More ${label}`} onPress={() => move(1)} />
    </div>
  );
}

type RowButtonProps = {
  side: 'before' | 'after';
  isShown: boolean;
  label: string;
  onPress: () => void;
};

function RowButton({ side, isShown, label, onPress }: RowButtonProps) {
  const Icon = side === 'before' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={label}
      // It stays in the page, so the focus is not lost when the end is reached.
      aria-disabled={!isShown}
      tabIndex={isShown ? 0 : -1}
      onClick={onPress}
      className={cn(
        'absolute top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-border bg-background text-foreground shadow-soft transition-[opacity,scale,background-color] duration-200 outline-none after:absolute after:-inset-1 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-90',
        side === 'before' ? 'left-0' : 'right-0',
        !isShown && 'pointer-events-none scale-75 opacity-0',
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );
}

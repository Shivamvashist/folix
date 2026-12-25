'use client';

import NumberFlow from '@number-flow/react';

import { useTable } from './light-table';
import { FOCUS } from './style';

/**
 * On a narrow page the sheet scrolls away, so this stays behind: the number of the frame being
 * read, which rolls over as you go and leads back to the sheet.
 */
export function BackToSheet({ count }: { count: number }) {
  const { current } = useTable();
  return (
    <div className="pointer-events-none sticky bottom-4 z-20 mt-16 flex justify-end @5xl:hidden">
      <a
        href="#sheet"
        aria-label="Back to the sheet"
        className={`pointer-events-auto flex items-center gap-2.5 rounded-full bg-[oklch(0.27_0.055_264)] py-2.5 pr-4 pl-3 text-sm leading-none text-[oklch(0.955_0.016_245)] shadow-[0_0_0_1px_oklch(0.955_0.016_245/0.18),0_10px_24px_-8px_oklch(0.16_0.04_262/0.6)] transition-transform duration-150 ease-out active:scale-95 motion-reduce:transition-none ${FOCUS}`}
      >
        <span aria-hidden="true" className="grid grid-cols-3 gap-[1.5px]">
          {Array.from({ length: 9 }, (_, index) => (
            <span
              key={index}
              className={`h-[5px] w-1 rounded-[0.5px] ${index === current % 9 ? 'bg-(--t-accent)' : 'bg-current opacity-45'}`}
            />
          ))}
        </span>
        <span aria-hidden="true" className="tabular-nums">
          <NumberFlow value={current + 1} format={{ minimumIntegerDigits: 2 }} willChange />
          <span className="opacity-60"> / {count}</span>
        </span>
      </a>
    </div>
  );
}

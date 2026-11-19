import { Asterisk } from 'lucide-react';

import { MARQUEE_ITEMS } from '@/content/marketing';

/** A slow band of the people Folix writes for. The second copy is hidden from screen readers. */
export function Marquee() {
  return (
    <div className="overflow-hidden border-y border-border bg-brand py-4 text-brand-foreground">
      <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
        <MarqueeRow />
        <MarqueeRow isDuplicate />
      </div>
    </div>
  );
}

function MarqueeRow({ isDuplicate = false }: { isDuplicate?: boolean }) {
  return (
    <ul aria-hidden={isDuplicate || undefined} className="flex shrink-0 items-center">
      {MARQUEE_ITEMS.map((item) => (
        <li
          key={item}
          className="flex items-center gap-6 pr-6 font-display text-xl font-semibold tracking-tight sm:text-2xl"
        >
          {item}
          <Asterisk aria-hidden="true" className="size-5" strokeWidth={2.5} />
        </li>
      ))}
    </ul>
  );
}

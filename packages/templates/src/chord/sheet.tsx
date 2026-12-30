import type { ReactNode } from 'react';

import { SCROLL_TOP } from '../page';
import { type GroundName, GROUNDS, LOUD } from './style';

/** A sheet pasted over the strings, to one side, so that they show on the other. */
export function Sheet({
  ground,
  side = 'left',
  className = '',
  children,
}: {
  ground: GroundName;
  side?: 'left' | 'right';
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-sheet=""
      className={`relative z-20 px-5 py-9 @3xl:px-12 @3xl:py-14 ${side === 'left' ? 'mr-5 @3xl:mr-[14cqi]' : 'ml-5 @3xl:ml-[14cqi]'} ${GROUNDS[ground]} ${className}`}
    >
      {children}
    </div>
  );
}

/** The name of a section, as large as the poster has room for, between the strings. */
export function SectionTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className={`relative z-10 px-5 pb-6 text-[clamp(4rem,15cqi,15rem)] @3xl:px-8 ${LOUD}`}>
      {children}
    </h2>
  );
}

export function PosterSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`pt-32 @3xl:pt-48 ${SCROLL_TOP}`}>
      <SectionTitle id={`${id}-title`}>{title}</SectionTitle>
      {children}
    </section>
  );
}

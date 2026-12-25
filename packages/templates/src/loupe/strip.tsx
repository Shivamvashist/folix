import type { ReactNode } from 'react';

import type { FittedName } from '../fit-name';

type StripProps = { heading: ReactNode; role: string; place: string };

/** The strip across the top of the sheet, large enough to read by eye, as archives label film. */
export function Strip({ heading, role, place }: StripProps) {
  return (
    <div className="flex shrink-0 items-end justify-between gap-[3cqw] bg-(--t-accent) px-[3cqw] pt-[2.6cqw] pb-[2.2cqw] text-(--t-on-accent)">
      {heading}
      <span
        aria-hidden="true"
        className="mb-[0.6cqw] max-w-[30cqw] shrink-0 text-right text-[2cqw] leading-[1.25] [overflow-wrap:anywhere]"
      >
        <span className="block font-bold">{role}</span>
        <span className="block">{place}</span>
      </span>
    </div>
  );
}

export function NameLines({ name }: { name: FittedName }) {
  return name.lines.map((line, index) => (
    <span key={index} className="block">
      {line}{' '}
    </span>
  ));
}

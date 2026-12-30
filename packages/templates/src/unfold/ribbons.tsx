import { FOCUS } from './style';

export type RibbonStop = {
  /** Where the ribbon leads. */
  id: string;
  label: string;
  /** The spreads it marks. */
  spreads: readonly string[];
};

/** Ribbons sewn into the book, one for each part. The one for the open pages hangs further out. */
export function Ribbons({ stops, open }: { stops: readonly RibbonStop[]; open: string }) {
  if (stops.length === 0) return null;
  return (
    <nav aria-label="Sections" className="absolute top-0 left-4 z-10 @4xl:left-0">
      <ul className="flex gap-1">
        {stops.map(({ id, label, spreads }, index) => {
          const isOpen = spreads.includes(open);
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={isOpen ? 'true' : undefined}
                className={`group flex h-14 items-start rounded-b-sm ${FOCUS}`}
              >
                <span
                  className={`flex items-end px-2 pb-3 text-[0.8rem] font-semibold text-(--ink) transition-[height] duration-300 ease-[cubic-bezier(0.3,1.6,0.5,1)] [clip-path:polygon(0_0,100%_0,100%_100%,50%_calc(100%-0.5rem),0_100%)] group-hover:h-13 motion-reduce:transition-none @4xl:px-3 @4xl:text-sm ${isOpen ? 'h-14 group-hover:h-14' : 'h-11'} ${index % 2 === 0 ? 'bg-(--sheet)' : 'bg-(--card)'}`}
                >
                  {label}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

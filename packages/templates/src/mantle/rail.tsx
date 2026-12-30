import type { MouseEvent } from 'react';

export type RailStop = { id: string; label: string };

type RailProps = {
  stops: readonly RailStop[];
  current: string;
  /** Not over the opening, which has the same links in words. */
  isShown: boolean;
  className: string;
};

/** Glides there, so that the hall is seen on the way. A new tab or a new window stays what it is. */
function travel(event: MouseEvent, id: string) {
  const section = document.getElementById(id);
  if (!section || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  section.scrollIntoView({ behavior: isCalm ? 'auto' : 'smooth' });
  window.history.replaceState(window.history.state, '', `#${id}`);
}

/** The way through the hall: one rivet for every section, on a chain down the edge of a wide page. */
export function Rail({ stops, current, isShown, className }: RailProps) {
  if (stops.length < 2) return null;
  return (
    <nav
      aria-label="Sections"
      className={`absolute inset-y-0 right-3 z-10 hidden items-center transition-[opacity,visibility] duration-500 in-[[inert]]:hidden motion-reduce:transition-none @6xl:flex ${isShown ? '' : 'invisible opacity-0'}`}
    >
      <ol className="relative before:absolute before:inset-y-5 before:right-[1.34rem] before:w-px before:bg-[color-mix(in_oklab,var(--gilt)_45%,transparent)]">
        {stops.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              onClick={(event) => travel(event, id)}
              aria-current={current === id ? 'location' : undefined}
              className={`group/stop pointer-events-auto relative flex h-11 items-center justify-end ${className}`}
            >
              <span className="translate-x-2 bg-[color-mix(in_oklab,var(--night)_88%,transparent)] px-3 py-1 text-sm opacity-0 transition duration-300 group-hover/stop:translate-x-0 group-hover/stop:opacity-100 group-focus-visible/stop:translate-x-0 group-focus-visible/stop:opacity-100 motion-reduce:transition-none">
                {label}
              </span>
              <span className="grid size-11 place-items-center">
                <span
                  aria-hidden="true"
                  className="size-2.5 rotate-45 border border-(--gilt) bg-(--night) transition duration-500 group-hover/stop:rotate-135 group-hover/stop:bg-(--gilt) group-aria-[current]/stop:scale-125 group-aria-[current]/stop:rotate-135 group-aria-[current]/stop:border-(--light) group-aria-[current]/stop:bg-(--light) group-aria-[current]/stop:shadow-[0_0_14px_1px_var(--light)] motion-reduce:transition-none"
                />
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

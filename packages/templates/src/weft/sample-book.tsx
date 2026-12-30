'use client';

import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';

import { SCROLL_TOP } from '../page';
import { Cloth } from './cloth';
import type { Recipe } from './patterns';
import { FOCUS, INK, MUTED, TITLE } from './style';

type Sample = {
  anchorId: string;
  title: string;
  year: string;
  recipe: Recipe;
  /** What the stripes stand for, in order. */
  stackLabel: string;
  stack: readonly string[];
  /** Year and role, points, longer parts and the link. */
  story: ReactNode;
};

type SampleBookProps = { samples: readonly Sample[]; accent: string };

const NO_SCRIPT = `
#projects [role='tablist'], #projects [role='tablist'] + div { display: none !important }
#projects [role='tabpanel'] { display: block !important }
#projects div:has(> [role='tablist']) { grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr)) !important }
`;

/**
 * Projects as a mill's sample book: a swatch for each, and one large piece on the table. On a narrow
 * screen the table is left out, so the words follow straight after the swatches. Picking
 * a swatch weaves the large piece again in that project's cloth. They work as tabs: arrow keys
 * move between swatches, `#work-<id>` opens one, and every story is in the page from the start.
 */
export function SampleBook({ samples, accent }: SampleBookProps) {
  const [openId, setOpenId] = useState(samples[0]?.anchorId ?? '');
  const [lit, setLit] = useState<number | null>(null);
  const tabsRef = useRef<Map<string, HTMLButtonElement>>(new Map());

  useEffect(() => {
    function openFromHash() {
      const id = window.location.hash.slice(1);
      if (!id.startsWith('work-')) return;
      setOpenId(id);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
    }
    const frame = requestAnimationFrame(openFromHash);
    window.addEventListener('hashchange', openFromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', openFromHash);
    };
  }, []);

  function open(anchorId: string) {
    setLit(null);
    setOpenId(anchorId);
    // Kept in step, so the address can be shared and a link to the project before still works.
    window.history.replaceState(null, '', `#${anchorId}`);
  }

  function handleKeyDown(event: KeyboardEvent, index: number) {
    const last = samples.length - 1;
    const following = index === last ? 0 : index + 1;
    const preceding = index === 0 ? last : index - 1;
    const targets: Record<string, number> = {
      ArrowRight: following,
      ArrowDown: following,
      ArrowLeft: preceding,
      ArrowUp: preceding,
      Home: 0,
      End: last,
    };
    const next = samples[targets[event.key] ?? -1];
    if (!next) return;
    event.preventDefault();
    open(next.anchorId);
    tabsRef.current.get(next.anchorId)?.focus();
  }

  // A link to a project that no longer exists falls back to the first one.
  const shown = samples.find((sample) => sample.anchorId === openId) ?? samples[0];
  if (!shown) return null;
  // One project has the table to itself: a single swatch to pick from would say nothing.
  const isAlone = samples.length === 1;

  return (
    <div
      className={`grid gap-x-10 gap-y-10 @3xl:grid-cols-2 @6xl:gap-x-14 ${isAlone ? '' : '@5xl:grid-cols-[15rem_minmax(0,1fr)_minmax(0,1.1fr)]'}`}
    >
      <div
        role="tablist"
        aria-label="Projects"
        hidden={isAlone}
        className="-mx-[4cqi] flex snap-x scroll-px-[4cqi] gap-4 overflow-x-auto px-[4cqi] pt-2 pb-4 [scrollbar-width:thin] @3xl:col-span-2 @5xl:col-span-1 @5xl:m-0 @5xl:-mt-2 @5xl:flex-col @5xl:gap-1.5 @5xl:self-start @5xl:overflow-visible @5xl:p-0"
      >
        {samples.map((sample, index) => (
          <Swatch
            key={sample.anchorId}
            ref={(element) => {
              if (element) tabsRef.current.set(sample.anchorId, element);
              else tabsRef.current.delete(sample.anchorId);
            }}
            sample={sample}
            index={index}
            accent={accent}
            isOpen={sample === shown}
            lit={sample === shown ? lit : null}
            onOpen={() => open(sample.anchorId)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          />
        ))}
      </div>

      <div
        className={`${isAlone ? '' : 'hidden @3xl:block'} @3xl:sticky @3xl:top-[calc(var(--page-top,0px)+2rem)] @3xl:self-start`}
      >
        <Cloth
          recipe={shown.recipe}
          accent={accent}
          pitch={5}
          pinked={14}
          lit={lit}
          isPressable
          className="aspect-[3/1] w-full touch-pan-y drop-shadow-[0_1px_1px_oklch(0.25_0.03_265/0.3)] drop-shadow-[0_18px_22px_oklch(0.25_0.03_265/0.16)] @3xl:aspect-[4/5]"
        />
        {shown.stack.length > 0 ? (
          <p className={`mt-6 text-sm text-pretty ${MUTED}`}>
            Every stripe is one of the tools. The longer its name, the wider the stripe.
          </p>
        ) : null}
      </div>

      {/* Without JavaScript there is nothing to pick with and no cloth, so every story is open. */}
      <noscript>
        <style>{NO_SCRIPT}</style>
      </noscript>
      {samples.map((sample) => (
        <div
          key={sample.anchorId}
          id={sample.anchorId}
          {...(isAlone ? {} : { role: 'tabpanel', 'aria-labelledby': `${sample.anchorId}-swatch` })}
          className={`${sample === shown ? 'animate-in duration-300 fade-in motion-reduce:animate-none' : 'hidden'} ${SCROLL_TOP}`}
        >
          <h3
            className={`text-[clamp(1.5rem,2.7cqi,2.4rem)] leading-[1.05] text-balance [overflow-wrap:anywhere] ${TITLE}`}
          >
            {sample.title}
          </h3>
          <Tools sample={sample} onLight={setLit} />
          {sample.story}
        </div>
      ))}
    </div>
  );
}

type SwatchProps = {
  sample: Sample;
  index: number;
  accent: string;
  isOpen: boolean;
  /** The stripe a visitor is asking about, on the open one. */
  lit: number | null;
  onOpen: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
  ref: (element: HTMLButtonElement | null) => void;
};

function Swatch({ sample, index, accent, isOpen, lit, onOpen, onKeyDown, ref }: SwatchProps) {
  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      id={`${sample.anchorId}-swatch`}
      aria-selected={isOpen}
      aria-controls={sample.anchorId}
      tabIndex={isOpen ? 0 : -1}
      onClick={onOpen}
      onKeyDown={onKeyDown}
      className={`group/swatch w-[min(27cqi,7rem)] shrink-0 snap-start text-left @5xl:grid @5xl:w-full @5xl:grid-cols-[3.75rem_minmax(0,1fr)] @5xl:items-center @5xl:gap-4 @5xl:py-1.5 ${FOCUS}`}
    >
      <span
        className={`block origin-top-left transition-transform duration-200 ease-out group-hover/swatch:rotate-3 motion-reduce:transition-none ${isOpen ? '-rotate-3' : ''}`}
      >
        <Cloth
          recipe={sample.recipe}
          accent={accent}
          pitch={3}
          pinked={6}
          lit={lit}
          seconds={0.6}
          delay={index * 0.07}
          className="aspect-square w-full drop-shadow-[0_1px_1px_oklch(0.25_0.03_265/0.3)]"
        />
      </span>
      <span className="mt-3 block @5xl:mt-0">
        <span className={`line-clamp-2 leading-tight font-medium ${isOpen ? INK : ''}`}>{sample.title}</span>
        <span
          aria-hidden="true"
          className={`mt-1.5 block h-0.5 origin-left bg-[linear-gradient(90deg,currentColor_60%,transparent_0)] bg-[length:0.6rem_2px] transition-transform duration-300 ease-out motion-reduce:transition-none ${isOpen ? 'scale-x-100' : 'scale-x-0'}`}
        />
        {sample.year ? <span className={`mt-1 block text-sm ${MUTED}`}>{sample.year}</span> : null}
      </span>
    </button>
  );
}

/** The project's tools. Resting on one brings its stripe in the cloth forward. */
function Tools({ sample, onLight }: { sample: Sample; onLight: (stripe: number | null) => void }) {
  if (sample.stack.length === 0) return null;
  return (
    <div className="mt-6">
      <p className={`text-sm ${MUTED}`}>{sample.stackLabel}</p>
      <ul
        className="mt-2 flex flex-wrap gap-x-1.5 gap-y-1.5"
        onPointerLeave={(event) => (event.pointerType === 'mouse' ? onLight(null) : undefined)}
      >
        {sample.stack.map((tool, index) => (
          <li
            key={`${tool}-${index}`}
            onPointerEnter={() => onLight(index)}
            className="cursor-default rounded-full border border-[oklch(0.25_0.03_265/0.22)] px-3 py-1 text-[0.95rem] transition-colors duration-150 hover:border-[oklch(0.25_0.03_265)] hover:bg-(--t-accent) hover:text-(--t-on-accent)"
          >
            {tool}
          </li>
        ))}
      </ul>
    </div>
  );
}

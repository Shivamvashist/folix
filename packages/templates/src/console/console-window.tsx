'use client';

import type { SectionId } from '@folix/schema';
import { motion, useAnimate, useReducedMotion } from 'motion/react';
import { type PointerEvent, type ReactNode, useEffect, useMemo, useState } from 'react';

import { Lamp, Lamps } from './lamps';
import { SessionContext } from './session';
import { StatusLine } from './status-line';
import { DIM, RULE, WINDOW } from './style';
import { useSection } from './use-section';

type ConsoleWindowProps = {
  /** Who and where, as in `shivam@folix`. */
  host: string;
  sections: readonly SectionId[];
  availability: ReactNode;
  /** In the editor the window holds still and has no status line. */
  isStill: boolean;
  children: ReactNode;
};

const REFUSALS = ['nice try', 'still here', 'it does not close', 'ok, stop'] as const;

/**
 * The one window of the page, and it behaves like one: yellow folds it, green makes it wide, and
 * red is refused. The title follows the section being read, and the last line shows how far along
 * that is. Resting on a tool marks it everywhere it was used.
 */
export function ConsoleWindow({ host, sections, availability, isStill, children }: ConsoleWindowProps) {
  const [tool, setTool] = useState<string | null>(null);
  const [isFolded, setIsFolded] = useState(false);
  const [isWide, setIsWide] = useState(false);
  const [refusals, setRefusals] = useState(0);
  const [isWriting, setIsWriting] = useState(false);
  const [frame, animate] = useAnimate<HTMLDivElement>();
  const isCalm = useReducedMotion();
  const section = useSection(frame, sections, isStill);
  const session = useMemo(() => ({ tool, setTool, section }), [tool, section]);

  // Whatever leads into the page has to find it open.
  useEffect(() => {
    const unfold = () => setIsFolded(false);
    window.addEventListener('hashchange', unfold);
    return () => window.removeEventListener('hashchange', unfold);
  }, []);

  useEffect(() => {
    if (refusals === 0) return;
    const timer = setTimeout(() => setRefusals(0), 2200);
    return () => clearTimeout(timer);
  }, [refusals]);

  function refuse() {
    setRefusals((count) => count + 1);
    if (!isCalm) void animate(frame.current, { x: [0, -9, 8, -6, 4, 0] }, { duration: 0.36 });
  }

  /** One listener for the whole window: which tool is under the pointer, and where the light falls. */
  function handlePointer(event: PointerEvent<HTMLElement>) {
    if (isStill || !(event.target instanceof Element)) return;
    const token = event.target.closest<HTMLElement>('[data-tool]');
    const next = token?.dataset.tool ?? null;
    if (next !== tool) setTool(next);
    const card = event.target.closest<HTMLElement>('[data-lit]');
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--x', `${event.clientX - box.left}px`);
    card.style.setProperty('--y', `${event.clientY - box.top}px`);
  }

  const title = refusals > 0 ? REFUSALS[Math.min(refusals, REFUSALS.length) - 1] : null;

  return (
    <SessionContext value={session}>
      <div
        ref={frame}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onPointerLeave={(event) => (event.pointerType === 'mouse' ? setTool(null) : undefined)}
        onFocus={(event) => setIsWriting(event.target.matches('input, textarea'))}
        onBlur={() => setIsWriting(false)}
        className={`mx-auto overflow-clip rounded-2xl border shadow-2xl transition-[max-width] duration-500 ease-out motion-reduce:transition-none ${isWide ? 'max-w-7xl' : 'max-w-4xl'} ${WINDOW}`}
      >
        <header className={`flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-1.5 ${RULE}`}>
          {isStill ? (
            <Lamps />
          ) : (
            <div className="group/lamps -ml-2 flex">
              <Lamp tone="red" sign="×" label="Close the window" onPress={refuse} />
              <Lamp
                tone="yellow"
                sign={isFolded ? '+' : '−'}
                label={isFolded ? 'Unfold the window' : 'Fold the window'}
                isOn={isFolded}
                onPress={() => setIsFolded(!isFolded)}
              />
              <Lamp
                tone="green"
                sign={isWide ? '‹' : '›'}
                label="Wide window"
                isOn={isWide}
                onPress={() => setIsWide(!isWide)}
                className="@max-5xl:hidden"
              />
            </div>
          )}
          <p className={`min-w-0 flex-1 truncate text-center text-xs ${DIM}`}>
            <span
              aria-hidden="true"
              key={title ?? section ?? 'home'}
              className="animate-in duration-200 fade-in"
            >
              {title ?? `${host}: ~${section ? `/${section}` : ''}`}
            </span>
          </p>
          {availability}
        </header>

        <motion.div
          initial={false}
          animate={{ height: isFolded ? 0 : 'auto' }}
          transition={{ duration: isCalm ? 0 : 0.45, ease: [0.3, 0, 0.1, 1] }}
          inert={isFolded}
          className={isFolded ? 'overflow-hidden' : 'overflow-clip'}
        >
          {children}
        </motion.div>
        {isStill ? null : (
          <StatusLine
            mode={isWriting ? 'insert' : tool ? 'grep' : isFolded ? 'folded' : 'normal'}
            text={tool}
            root={frame}
          />
        )}
      </div>
    </SessionContext>
  );
}

'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

import { EASE, FAINT, GLASS, GLOW, HUD, LINE } from './style';

const CORNERS = [
  'top-[-1px] left-[-1px] border-t border-l group-hover/panel:-translate-x-1 group-hover/panel:-translate-y-1',
  'top-[-1px] right-[-1px] border-t border-r group-hover/panel:translate-x-1 group-hover/panel:-translate-y-1',
  'bottom-[-1px] left-[-1px] border-b border-l group-hover/panel:-translate-x-1 group-hover/panel:translate-y-1',
  'bottom-[-1px] right-[-1px] border-r border-b group-hover/panel:translate-x-1 group-hover/panel:translate-y-1',
];

type PanelProps = {
  id: string;
  title: string;
  /** A short code on the right of the header: `SYS-02`. */
  code: string;
  /** Order on the page, for the power on stagger. */
  order: number;
  isEditing: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * One HUD panel: glass, a hairline frame and four accent brackets that open out when the
 * pointer is over it, like a target lock. On the public page each panel powers on as it
 * scrolls into view: a slit that opens and flickers once. In the editor panels are just there.
 */
export function Panel({ id, title, code, order, isEditing, className = '', children }: PanelProps) {
  const prefersReducedMotion = useReducedMotion();
  const body = (
    <>
      {CORNERS.map((corner) => (
        <span
          key={corner}
          aria-hidden="true"
          className={`absolute size-3 border-(--t-accent) transition-transform duration-300 ${corner}`}
        />
      ))}
      <header className="mb-5 flex items-center justify-between gap-3">
        <h2 id={`${id}-title`} className={`${HUD} ${GLOW}`}>
          {title}
        </h2>
        <span aria-hidden="true" className={`${HUD} ${FAINT}`}>
          {code}
        </span>
      </header>
      {children}
    </>
  );
  const frame = `group/panel relative scroll-mt-16 border p-5 @2xl:p-6 ${GLASS} ${LINE} ${className}`;

  if (isEditing) {
    return (
      <section id={id} aria-labelledby={`${id}-title`} className={frame}>
        {body}
      </section>
    );
  }
  return (
    <motion.section
      id={id}
      aria-labelledby={`${id}-title`}
      className={frame}
      initial={{ opacity: 0, clipPath: 'inset(48% 0% 48% 0%)' }}
      whileInView={{
        opacity: [0, 1, 0.55, 1],
        clipPath: 'inset(0% 0% 0% 0%)',
        transitionEnd: { clipPath: 'none' },
      }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.55, delay: Math.min(order, 6) * 0.07, ease: EASE }
      }
    >
      {body}
    </motion.section>
  );
}

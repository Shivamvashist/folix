'use client';

import { HEADING_FONT_IDS, type HeadingFontId } from '@folix/schema';
import { HEADING_FONTS } from '@folix/templates';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

type FontCycleProps = {
  /** Undefined means each template keeps its own font. */
  value: HeadingFontId | undefined;
  onChange: (font: HeadingFontId | undefined) => void;
};

const CHOICES: readonly (HeadingFontId | undefined)[] = [undefined, ...HEADING_FONT_IDS];

/** One button that steps through the heading fonts. The name rolls over like a counter. */
export function FontCycle({ value, onChange }: FontCycleProps) {
  const shouldReduceMotion = useReducedMotion();
  const font = value ? HEADING_FONTS[value] : undefined;
  const name = font?.name ?? 'Own fonts';

  function handleClick() {
    onChange(CHOICES[(CHOICES.indexOf(value) + 1) % CHOICES.length]);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`Heading font: ${name}. Try the next one`}
      title="Try the next heading font"
      style={font ? { fontFamily: font.family } : undefined}
      className="flex h-9 items-center gap-2 rounded-full px-2.5 text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span aria-hidden="true" className="text-base font-semibold">
        Aa
      </span>
      <span className="relative grid h-5 w-24 overflow-hidden text-left">
        <AnimatePresence initial={false}>
          <motion.span
            key={name}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={
              shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }
            }
            className="col-start-1 row-start-1 truncate leading-5"
          >
            {name}
          </motion.span>
        </AnimatePresence>
      </span>
    </button>
  );
}

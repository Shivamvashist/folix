'use client';

import { ACCENT_IDS, type AccentId, HEADING_FONT_IDS, type HeadingFontId } from '@folix/schema';
import { Dices } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';

import { AccentDots } from '@/components/templates/accent-dots';
import { FontCycle } from '@/components/templates/font-cycle';

/** What every preview in the gallery is wearing. */
export type Look = { name: string; accent: AccentId; font: HeadingFontId | undefined };

type TryOnBarProps = {
  look: Look;
  onChange: (look: Look) => void;
};

/** A random item that is not the current one, so a roll always changes something. */
function pickOther<TItem>(items: readonly TItem[], current: TItem | undefined): TItem | undefined {
  const others = items.filter((item) => item !== current);
  return others[Math.floor(Math.random() * others.length)];
}

/** Name, accent and font, put on every preview at once. Nothing here is saved. */
export function TryOnBar({ look, onChange }: TryOnBarProps) {
  const shouldReduceMotion = useReducedMotion();
  const [rolls, setRolls] = useState(0);

  function handleRoll() {
    setRolls((count) => count + 1);
    onChange({
      ...look,
      accent: pickOther(ACCENT_IDS, look.accent) ?? look.accent,
      font: pickOther(HEADING_FONT_IDS, look.font),
    });
  }

  return (
    <div
      role="group"
      aria-label="Try a look on every template"
      className="flex flex-wrap items-center gap-x-1 gap-y-2 rounded-3xl border border-border bg-background/85 p-1.5 shadow-soft backdrop-blur-xl sm:rounded-full"
    >
      <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full bg-muted pr-3 pl-4 text-sm focus-within:ring-3 focus-within:ring-ring/50 sm:flex-none">
        <span className="shrink-0 text-muted-foreground">Name</span>
        <input
          value={look.name}
          onChange={(event) => onChange({ ...look, name: event.target.value })}
          maxLength={40}
          autoComplete="off"
          aria-label="Name on the page"
          placeholder="Shivam"
          className="w-full min-w-0 bg-transparent font-medium outline-none placeholder:text-muted-foreground sm:w-36"
        />
      </label>
      <div className="order-last flex basis-full flex-wrap items-center gap-1 sm:order-none sm:basis-auto">
        <AccentDots value={look.accent} onChange={(accent) => onChange({ ...look, accent })} />
        <FontCycle value={look.font} onChange={(font) => onChange({ ...look, font })} />
      </div>
      <button
        type="button"
        onClick={handleRoll}
        aria-label="Surprise me with a colour and a font"
        title="Surprise me"
        className="ml-auto grid size-9 place-items-center rounded-full bg-foreground text-background transition-transform outline-none hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95"
      >
        <motion.span
          animate={{ rotate: rolls * 180 }}
          transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 220, damping: 14 }}
        >
          <Dices aria-hidden="true" className="size-4" />
        </motion.span>
      </button>
    </div>
  );
}

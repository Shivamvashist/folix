'use client';

import type { TemplateId } from '@folix/schema';
import type { TemplateDefinition } from '@folix/templates';
import { ArrowDown } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { type PointerEvent, useRef, useState } from 'react';

import { usePremium } from '@/components/premium/premium-provider';
import { useTemplates } from '@/components/templates/templates-context';
import { Button } from '@/components/ui/button';
import { isComingSoon } from '@/config/premium';
import { cn } from '@/lib/utils';

type MoodPadProps = {
  /** Brings the matched template's card into view. */
  onShow: (templateId: TemplateId) => void;
};

/** A place on the pad, each axis 0 to 1. The pad draws `tech` upwards. */
type Mood = TemplateDefinition['mood'];

const START: Mood = { energy: 0.5, tech: 0.36 };

/** Keeps marks and the dot off the very edge. */
const INSET = 8;

const toLeft = (mood: Mood) => `${INSET + mood.energy * (100 - INSET * 2)}%`;
const toTop = (mood: Mood) => `${INSET + (1 - mood.tech) * (100 - INSET * 2)}%`;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

function getClosest(list: readonly TemplateDefinition[], mood: Mood): TemplateDefinition | undefined {
  const distance = ({ mood: at }: TemplateDefinition) =>
    Math.hypot(at.energy - mood.energy, at.tech - mood.tech);
  return [...list].sort((a, b) => distance(a) - distance(b))[0];
}

/**
 * A small map of every template by how it feels. Drag the dot and the closest one is named.
 * The marks are buttons, so a keyboard reaches every template without the dot.
 */
export function MoodPad({ onShow }: MoodPadProps) {
  const shouldReduceMotion = useReducedMotion();
  const padRef = useRef<HTMLDivElement>(null);
  const [mood, setMood] = useState(START);
  const [isDragging, setIsDragging] = useState(false);
  const { isPremium } = usePremium();
  // It answers "which one is for me", so it leaves out what cannot be had yet.
  const list = useTemplates().list.filter(({ id }) => !isComingSoon(id, isPremium));
  const match = getClosest(list, mood);
  if (!match) return null;

  function moveTo(event: PointerEvent) {
    const box = padRef.current?.getBoundingClientRect();
    if (!box) return;
    const across = ((event.clientX - box.left) / box.width) * 100;
    const down = ((event.clientY - box.top) / box.height) * 100;
    const span = 100 - INSET * 2;
    setMood({ energy: clamp((across - INSET) / span), tech: clamp(1 - (down - INSET) / span) });
  }

  const spring = shouldReduceMotion
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 380, damping: 30 } as const);

  return (
    <section
      aria-labelledby="mood-title"
      className="grid gap-6 rounded-[2rem] border border-border bg-card p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]"
    >
      <div className="flex flex-col p-2">
        <h2 id="mood-title" className="font-display text-2xl font-semibold tracking-tight">
          Not sure? Follow a feeling.
        </h2>
        <p className="mt-2 text-muted-foreground">
          Drag the dot to where your page should sit. We point at the closest template.
        </p>
        <div aria-live="polite" className="mt-6 min-h-28 md:mt-auto md:pt-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={match.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
            >
              <p className="font-display text-4xl font-semibold tracking-tight">{match.name}</p>
              <p className="mt-1.5 text-muted-foreground">{match.description}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <Button variant="outline" size="sm" className="mt-4 self-start" onClick={() => onShow(match.id)}>
          Show me {match.name}
          <ArrowDown aria-hidden="true" />
        </Button>
      </div>

      <div
        ref={padRef}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          setIsDragging(true);
          moveTo(event);
        }}
        onPointerMove={(event) => {
          if (isDragging) moveTo(event);
        }}
        onLostPointerCapture={() => setIsDragging(false)}
        className="relative aspect-[4/3] cursor-crosshair overflow-hidden rounded-3xl bg-muted bg-[radial-gradient(var(--input)_1px,transparent_1px)] bg-size-[1.25rem_1.25rem] select-none sm:aspect-[16/9] md:aspect-auto md:min-h-80"
      >
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
          <line
            x1={toLeft(mood)}
            y1={toTop(mood)}
            x2={toLeft(match.mood)}
            y2={toTop(match.mood)}
            className="stroke-foreground/50"
            strokeWidth="1.5"
            strokeDasharray="2 5"
            strokeLinecap="round"
          />
        </svg>
        <span aria-hidden="true" className="pointer-events-none text-xs text-muted-foreground">
          <span className="absolute top-3 left-1/2 -translate-x-1/2">technical</span>
          <span className="absolute bottom-3 left-1/2 -translate-x-1/2">warm</span>
          <span className="absolute top-1/2 left-3 -translate-y-1/2">still</span>
          <span className="absolute top-1/2 right-3 -translate-y-1/2">playful</span>
        </span>
        {list.map((template) => {
          const isMatch = template.id === match.id;
          return (
            <button
              key={template.id}
              type="button"
              aria-label={template.name}
              aria-pressed={isMatch}
              title={template.name}
              onClick={(event) => {
                // A real click already moved the dot on pointer down. This is for the keyboard.
                if (event.detail === 0) setMood(template.mood);
              }}
              style={{ left: toLeft(template.mood), top: toTop(template.mood) }}
              className={cn(
                'absolute grid size-9 -translate-1/2 place-items-center rounded-full border text-xs font-semibold transition-[scale,background-color,color] duration-300 outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
                isMatch
                  ? 'scale-125 border-foreground bg-foreground text-background'
                  : 'border-input bg-card text-foreground',
              )}
            >
              {template.mark}
            </button>
          );
        })}
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ left: toLeft(mood), top: toTop(mood), scale: isDragging ? 1.25 : 1 }}
          transition={isDragging ? { duration: 0 } : spring}
          className="absolute -mt-3 -ml-3 size-6 cursor-grab touch-none rounded-full border-2 border-foreground bg-brand shadow-lift active:cursor-grabbing"
        />
      </div>
    </section>
  );
}

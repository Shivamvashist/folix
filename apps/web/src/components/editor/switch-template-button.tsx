'use client';

import type { TemplateDefinition } from '@folix/templates';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';

import { useTemplates } from '@/components/templates/templates-context';
import { cn } from '@/lib/utils';

type SwitchTemplateButtonProps = {
  current: TemplateDefinition;
  isOpen: boolean;
  onToggle: () => void;
  /** Id of the list this opens. */
  controls: string;
};

const SPRING = { type: 'spring', stiffness: 320, damping: 20 } as const;

/** Where each card of the hand rests, fans out to on hover, and sits while the list is open. */
const CARDS: readonly Variants[] = [
  {
    rest: { rotate: 0, x: 0, y: 0 },
    hover: { rotate: 0, x: 0, y: -5 },
    open: { rotate: 0, x: 0, y: -2 },
  },
  {
    rest: { rotate: 7, x: 4, y: 1 },
    hover: { rotate: 13, x: 12, y: 0 },
    open: { rotate: 10, x: 8, y: 1 },
  },
  {
    rest: { rotate: -7, x: -4, y: 1 },
    hover: { rotate: -13, x: -12, y: 0 },
    open: { rotate: -10, x: -8, y: 1 },
  },
];

/**
 * Opens the list of templates. It holds a small hand of cards, the current template in front
 * and the next two behind it. The hand fans out under the pointer, and a newly picked template
 * is dealt onto the front.
 */
export function SwitchTemplateButton({ current, isOpen, onToggle, controls }: SwitchTemplateButtonProps) {
  const shouldReduceMotion = useReducedMotion();
  // The gestures stay on either way: taking them off changes the server's markup.
  const transition = shouldReduceMotion ? { duration: 0 } : SPRING;
  const deck = useTemplates().collections.flatMap((collection) => collection.templates);
  const at = Math.max(
    0,
    deck.findIndex((template) => template.id === current.id),
  );
  // With one or two templates left the same card is not dealt twice.
  const hand = deck.slice(at).concat(deck.slice(0, at)).slice(0, CARDS.length);

  return (
    <motion.button
      type="button"
      aria-expanded={isOpen}
      aria-controls={isOpen ? controls : undefined}
      onClick={onToggle}
      initial={false}
      animate={isOpen ? 'open' : 'rest'}
      whileHover="hover"
      whileFocus="hover"
      whileTap={{ scale: shouldReduceMotion ? 1 : 0.98 }}
      className={cn(
        'group flex w-full items-center gap-3 rounded-3xl border bg-card p-4 pl-8 text-left transition-[border-color,box-shadow] duration-200 outline-none hover:shadow-soft focus-visible:ring-3 focus-visible:ring-ring/50',
        isOpen ? 'border-foreground' : 'border-border hover:border-input',
      )}
    >
      <span aria-hidden="true" className="relative block h-13 w-10 shrink-0 perspective-midrange">
        {hand
          .map((template, place) => (
            <motion.span
              key={place}
              variants={CARDS[place]}
              transition={transition}
              className="absolute inset-0 origin-bottom"
            >
              <AnimatePresence initial={false}>
                <motion.span
                  key={template.id}
                  initial={shouldReduceMotion ? false : { rotateY: 90, y: -14 }}
                  animate={{ rotateY: 0, y: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, transition: { duration: 0.12 } }}
                  transition={SPRING}
                  className={cn(
                    'absolute inset-0 flex items-center justify-center rounded-lg border text-sm font-semibold shadow-soft ring-2 ring-card',
                    template.tone === 'dark'
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-input bg-background text-foreground',
                  )}
                >
                  {template.mark}
                </motion.span>
              </AnimatePresence>
            </motion.span>
          ))
          .reverse()}
      </span>
      <span className="min-w-0 flex-1 pl-5">
        <span className="block font-display leading-tight font-semibold tracking-tight">
          {isOpen ? 'Hide templates' : 'Switch template'}
        </span>
        <span className="mt-0.5 block truncate text-sm text-muted-foreground">Wearing {current.name}</span>
      </span>
      <ChevronDown
        aria-hidden="true"
        className={cn(
          'size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:text-foreground',
          isOpen ? 'rotate-180' : 'group-hover:translate-y-0.5',
        )}
      />
    </motion.button>
  );
}

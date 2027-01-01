'use client';

import { PREMIUM_TEMPLATE_IDS, type TemplateId } from '@folix/schema';
import { motion, useReducedMotion } from 'motion/react';

import { TemplatePoster } from '@/components/templates/template-poster';

/** Where each card of the hand lies, from the middle one outwards. */
const PLACES = [
  { x: 0, y: 0, rotate: -1.5 },
  { x: -52, y: 9, rotate: -11 },
  { x: 52, y: 9, rotate: 9 },
  { x: -96, y: 28, rotate: -20 },
  { x: 96, y: 28, rotate: 18 },
] as const;

/** The premium templates, dealt as a hand of cards. The one in question lies in front. */
export function TemplatesScene({ front }: { front?: TemplateId }) {
  const shouldReduceMotion = useReducedMotion();
  const hand = front
    ? [front, ...PREMIUM_TEMPLATE_IDS.filter((id) => id !== front)]
    : [...PREMIUM_TEMPLATE_IDS];
  return (
    <div className="absolute inset-0 grid place-items-center">
      {hand
        .slice(0, PLACES.length)
        .map((id, index) => {
          const { x, y, rotate } = PLACES[index] ?? PLACES[0];
          return (
            <motion.div
              key={id}
              initial={shouldReduceMotion ? false : { x: 0, y: '60%', rotate: 0, opacity: 0 }}
              whileInView={{ x: `${x}%`, y: `${y}%`, rotate, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ type: 'spring', stiffness: 170, damping: 19, delay: 0.06 * index }}
              className="col-start-1 row-start-1 aspect-4/3 w-[38cqw] max-w-64 origin-bottom overflow-hidden rounded-xl bg-pass-raised shadow-lift ring-1 ring-pass-foreground/15"
            >
              <TemplatePoster templateId={id} sizes="16rem" />
            </motion.div>
          );
        })
        .reverse()}
    </div>
  );
}

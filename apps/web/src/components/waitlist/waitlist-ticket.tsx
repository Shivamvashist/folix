import { Check } from 'lucide-react';
import { motion } from 'motion/react';
import type { Ref } from 'react';

import { Highlight } from '@/components/shared/marks';
import { WAITLIST } from '@/content/waitlist';
import { cn } from '@/lib/utils';

const { ticket } = WAITLIST;
/** More letters than this are written smaller, so a name stays a line or two. */
const LONG_NAME = 16;

type WaitlistTicketProps = {
  ref: Ref<HTMLHeadingElement>;
  name: string;
  email: string;
  isStill: boolean;
};

/** What the slot hands back: the name on the list, in ink, and a stamp that lands on it. */
export function WaitlistTicket({ ref, name, email, isStill }: WaitlistTicketProps) {
  return (
    <div className="relative rounded-t-2xl bg-card px-6 pt-6 pb-12 shadow-soft ring-1 ring-border sm:px-9 sm:pt-8">
      <p className="font-mono text-xs text-muted-foreground">{ticket.label}</p>
      <p
        className={cn(
          'mt-4 max-w-[calc(100%-5rem)] font-hand leading-none font-bold break-words sm:max-w-[calc(100%-7rem)]',
          name.length > LONG_NAME ? 'text-3xl sm:text-4xl' : 'text-5xl sm:text-6xl',
        )}
      >
        <Highlight isAnimated className="max-w-full">
          {name}
        </Highlight>
      </p>
      <motion.p
        aria-hidden="true"
        initial={isStill ? false : { opacity: 0, scale: 1.9, rotate: 4 }}
        animate={{ opacity: 1, scale: 1, rotate: -11 }}
        transition={{ delay: 1, duration: 0.28, ease: [0.5, 0, 0.9, 0.5] }}
        className="absolute top-6 right-5 flex size-20 flex-col items-center justify-center rounded-full border-2 border-brand-text text-center font-mono text-[0.65rem] leading-tight text-brand-text outline-1 -outline-offset-6 outline-brand-text sm:top-8 sm:right-8 sm:size-24 sm:text-xs"
      >
        <Check className="size-5" strokeWidth={3} />
        <span className="w-min min-w-12">{ticket.stamp}</span>
      </motion.p>
      <div className="mt-7 border-t border-dashed border-input pt-5">
        <h3
          ref={ref}
          tabIndex={-1}
          className="font-display text-2xl font-semibold tracking-tight outline-none"
        >
          {ticket.title}
        </h3>
        <p className="mt-2 text-muted-foreground">
          {ticket.body[0]} <span className="font-medium break-all text-foreground">{email}</span>{' '}
          {ticket.body[1]}
        </p>
      </div>
    </div>
  );
}

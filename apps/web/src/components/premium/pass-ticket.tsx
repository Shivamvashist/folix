'use client';

import { motion, useReducedMotion } from 'motion/react';

import { LogoMark } from '@/components/brand/logo';
import { FOIL_HANDLERS } from '@/lib/foil-light';
import { cn } from '@/lib/utils';

type PassTicketProps = {
  /** The large words: how long it lasts, or until when. */
  title: string;
  /** Small, above them. */
  label: string;
  /** Whose it is, signed by hand. */
  name: string;
  /** A stamp across it. */
  stamp?: string | null;
  className?: string;
};

/**
 * The pass as a thing: a ticket on dark paper, with a stub of foil. It leans towards the pointer and the
 * foil catches the light. Everything in it is measured from its own width, so it fits any place.
 */
export function PassTicket({ title, label, name, stamp, className }: PassTicketProps) {
  const shouldReduceMotion = useReducedMotion();
  return (
    <div
      {...FOIL_HANDLERS}
      className={cn('foil-light group/pass @container w-full perspective-[60rem]', className)}
    >
      <div className="drop-shadow-[0_1.4rem_1.6rem_var(--shadow-color-3)] transition-transform duration-300 ease-out motion-safe:transform-[rotateX(calc(var(--lean-y,0)*-5deg))_rotateY(calc(var(--lean-x,0)*7deg))]">
        <div className="ticket relative flex aspect-[2.05/1] overflow-hidden rounded-[4cqw] bg-pass text-pass-foreground [--bite:2.6cqw] [--stub:21cqw]">
          <div className="relative flex min-w-0 flex-1 flex-col justify-between p-[5cqw]">
            <p className="flex items-center gap-[1.6cqw] font-display text-[4cqw] leading-none font-semibold tracking-tight">
              <LogoMark className="size-[4.6cqw]" />
              folix premium
            </p>
            {/* A new length is dealt onto the ticket. */}
            <div className="perspective-midrange">
              <p className="text-[3.1cqw] leading-none text-pass-muted">{label}</p>
              <motion.p
                key={title}
                initial={shouldReduceMotion ? false : { rotateX: -80, opacity: 0, y: 10 }}
                animate={{ rotateX: 0, opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                className="mt-[1.6cqw] origin-bottom truncate pb-[0.1em] font-display text-[12.5cqw] leading-none font-semibold tracking-[-0.045em]"
              >
                {title}
              </motion.p>
            </div>
            <p className="truncate pr-[2cqw] font-hand text-[6.4cqw] leading-[1.1] font-semibold">{name}</p>
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-y-[3.6cqw] right-(--stub) border-l-2 border-dotted border-pass-foreground/30"
          />
          <div aria-hidden="true" className="foil relative grid w-(--stub) shrink-0 place-items-center">
            <span className="rotate-180 font-display text-[6.6cqw] font-semibold tracking-tight text-pass [writing-mode:vertical-rl]">
              everything
            </span>
          </div>
          {stamp ? (
            <motion.span
              initial={shouldReduceMotion ? false : { scale: 2.4, rotate: -24, opacity: 0 }}
              animate={{ scale: 1, rotate: -9, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              className="absolute top-[7cqw] right-[26cqw] rounded-[1.6cqw] border-[0.7cqw] border-brand px-[2.6cqw] py-[1.5cqw] font-display text-[4.2cqw] leading-none font-semibold text-brand"
            >
              {stamp}
            </motion.span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

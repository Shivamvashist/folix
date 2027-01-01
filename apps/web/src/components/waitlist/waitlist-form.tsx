'use client';

import { type WaitlistField } from '@folix/schema';
import { ArrowDown, Check } from 'lucide-react';
import { motion } from 'motion/react';
import { type FormEvent, useEffect, useRef, useState } from 'react';

import { KeyButton } from '@/components/shared/key-button';
import { focusWaitlist } from '@/components/waitlist/focus-waitlist';
import { useWaitlist } from '@/components/waitlist/use-waitlist';
import { useWaitlistCount } from '@/components/waitlist/use-waitlist-count';
import { WaitlistCounter } from '@/components/waitlist/waitlist-counter';
import { WaitlistPaper } from '@/components/waitlist/waitlist-paper';
import { WaitlistTicket } from '@/components/waitlist/waitlist-ticket';
import { WaitlistWorking } from '@/components/waitlist/waitlist-working';
import { WAITLIST_FORM_ID } from '@/config/routes';
import { WAITLIST } from '@/content/waitlist';
import { REDUCED_MOTION, useMediaQuery } from '@/hooks/use-media-query';
import { cn } from '@/lib/utils';

const { form, ticket } = WAITLIST;
/** How long the sheet takes to go into the slot, in seconds. */
const SWALLOW_FOR = 0.6;
/** The machine works at least this long: a paper in and a ticket out, in milliseconds. */
const WORK_FOR = 1500;
/** Bite by bite: two steps in, one step back. In pixels. */
const BITES = [0, 16, 11, 27, 22, 38];

/**
 * The waitlist form is a sheet of paper in the slot of the machine. Sent, the sheet is taken in, and a
 * ticket with the name on it comes back out of the same slot.
 */
export function WaitlistForm() {
  const waitlist = useWaitlist();
  const { count, addOne } = useWaitlistCount();
  const { draft, isReady, isSending, hasJoined, failure } = waitlist;
  /** The ticket comes once the sheet is all the way in. */
  const [hasTicket, setHasTicket] = useState(false);
  const isStill = useMediaQuery(REDUCED_MOTION);
  const element = useRef<HTMLFormElement>(null);
  const opening = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Back from the tour. Runs again when Next shows this page a second time.
  useEffect(() => {
    if (window.location.hash === `#${WAITLIST_FORM_ID}`) focusWaitlist();
  }, []);

  // The ticket is shorter than the sheet. The slot moves up to it, and it has to stay in sight.
  useEffect(() => {
    const [box, title] = [opening.current, heading.current];
    if (!hasTicket || !box || !title) return;
    const from = box.style.height;
    const to = `${title.closest('[data-ticket]')?.clientHeight ?? 0}px`;
    const behavior = isStill ? 'instant' : 'smooth';
    box
      .animate([{ height: from }, { height: to }], {
        duration: isStill ? 0 : 500,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      })
      .finished.then(() => element.current?.scrollIntoView({ block: 'nearest', behavior }))
      .catch(() => undefined);
    box.style.height = '';
    title.focus({ preventScroll: true });
  }, [hasTicket, isStill]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending || hasJoined) return;
    if (!isReady) {
      waitlist.check('name', 'email', 'feedback');
      const first = (['name', 'email', 'feedback'] satisfies WaitlistField[]).find(
        (field) => waitlist.errors[field],
      );
      element.current?.querySelector<HTMLElement>(`[name=${first}]`)?.focus();
      return;
    }
    // Held at this height, so nothing moves while the sheet goes in.
    const height = opening.current?.offsetHeight ?? 0;
    if (!(await waitlist.send(isStill ? 0 : WORK_FOR))) return;
    addOne();
    if (opening.current) opening.current.style.height = `${height}px`;
    if (isStill) setHasTicket(true);
  }

  return (
    <form ref={element} onSubmit={handleSubmit} noValidate className="mx-auto w-full max-w-xl scroll-my-6">
      <div ref={opening} className="overflow-hidden px-3 pt-2 sm:px-8">
        {hasTicket ? (
          <motion.div
            data-ticket=""
            initial={isStill ? false : { y: '100%' }}
            animate={{ y: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          >
            <WaitlistTicket
              ref={heading}
              name={draft.name.trim()}
              email={draft.email.trim()}
              isStill={isStill}
            />
          </motion.div>
        ) : (
          <motion.div
            inert={isSending || hasJoined}
            initial={false}
            animate={{ y: hasJoined ? '102%' : isSending ? (isStill ? 10 : BITES) : 0 }}
            transition={
              hasJoined
                ? { duration: isStill ? 0 : SWALLOW_FOR, ease: [0.6, 0, 0.85, 0.4] }
                : isSending && !isStill
                  ? { duration: WORK_FOR / 1000, ease: 'easeInOut' }
                  : { type: 'spring', stiffness: 380, damping: 26 }
            }
            onAnimationComplete={() => {
              if (hasJoined) setHasTicket(true);
            }}
          >
            <WaitlistPaper waitlist={waitlist} />
          </motion.div>
        )}
      </div>

      {/* It chews as it works, in time with the bites. */}
      <motion.div
        className="relative z-10 -mt-6 origin-bottom"
        initial={false}
        animate={
          isSending && !isStill ? { scaleX: [1, 1.008, 1], scaleY: [1, 0.982, 1] } : { scaleX: 1, scaleY: 1 }
        }
        transition={
          isSending && !isStill
            ? { duration: 0.3, repeat: Infinity, ease: 'easeInOut' }
            : { type: 'spring', stiffness: 400, damping: 12 }
        }
      >
        {/* The lip of the slot. The sheet goes behind it. */}
        <div className="mx-auto flex h-7 w-[calc(100%-0.5rem)] items-start rounded-t-xl bg-brand-foreground px-6 pt-2 ring-1 ring-foreground/20 sm:w-[calc(100%-2.5rem)]">
          <span
            aria-hidden="true"
            className={cn(
              'h-1 w-full rounded-full bg-brand transition-opacity duration-500',
              isSending ? 'animate-pulse' : isReady ? 'opacity-100' : 'opacity-35',
            )}
          />
        </div>
        <div className="relative -mt-2 rounded-4xl bg-brand p-5 text-center text-brand-foreground shadow-lift sm:p-6">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0.25rem_0_color-mix(in_oklab,var(--brand),white_55%),inset_0_-0.5rem_0_color-mix(in_oklab,var(--brand),var(--brand-foreground)_18%)]"
          />
          <WaitlistCounter count={count} />
          <KeyButton
            type="submit"
            tone="machine"
            isDown={isSending || hasJoined}
            aria-disabled={!isReady || isSending || hasJoined}
            className={cn(
              'relative mt-5 h-13 w-full text-lg transition-opacity duration-300',
              !isReady && !hasJoined && 'opacity-45',
            )}
          >
            {isSending && !isStill ? (
              <WaitlistWorking />
            ) : (
              <>
                {hasJoined ? form.done : isSending ? form.sending : form.submit}
                {hasJoined ? (
                  <Check aria-hidden="true" />
                ) : (
                  <ArrowDown aria-hidden="true" className={cn(isReady && 'group-hover/key:animate-bounce')} />
                )}
              </>
            )}
          </KeyButton>
          <p className="relative mt-3 pb-1 text-sm text-balance">
            {hasTicket ? (
              <button
                type="button"
                onClick={() => {
                  setHasTicket(false);
                  waitlist.startOver();
                }}
                className="rounded-sm underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-brand-foreground/50"
              >
                {ticket.again}
              </button>
            ) : (
              form.promise
            )}
          </p>
        </div>
      </motion.div>
      <p role="alert" className="mt-5 min-h-5 text-center text-sm text-destructive">
        {failure}
      </p>
      <p role="status" className="sr-only">
        {isSending ? form.sending : ''}
      </p>
    </form>
  );
}

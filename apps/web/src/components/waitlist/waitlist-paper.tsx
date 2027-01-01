import { WAITLIST_LIMITS } from '@folix/schema';
import { useId, useState } from 'react';

import { Note } from '@/components/shared/marks';
import { PaperField } from '@/components/waitlist/paper-field';
import { PriceSlider } from '@/components/waitlist/price-slider';
import type { useWaitlist } from '@/components/waitlist/use-waitlist';
import { WAITLIST } from '@/content/waitlist';
import { cn } from '@/lib/utils';

const { form } = WAITLIST;

/**
 * The sheet to write on. Two more questions open below the email once somebody starts to write it. They
 * only ever push down, so the line being written never moves.
 */
export function WaitlistPaper({ waitlist }: { waitlist: ReturnType<typeof useWaitlist> }) {
  const { draft, write, errors, errorOf, check } = waitlist;
  const feedbackId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const feedbackError = errorOf('feedback');

  return (
    <div className="rounded-t-2xl bg-card px-6 pt-7 pb-14 shadow-soft ring-1 ring-border sm:px-9 sm:pt-9">
      <PaperField
        label={form.name}
        name="name"
        autoComplete="name"
        maxLength={WAITLIST_LIMITS.nameMax}
        value={draft.name}
        error={errorOf('name')}
        isGood={!errors.name}
        onChange={(event) => write({ name: event.target.value })}
        onBlur={() => {
          if (draft.name) check('name');
        }}
      />
      <PaperField
        className="mt-6"
        label={form.email}
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={WAITLIST_LIMITS.emailMax}
        value={draft.email}
        error={errorOf('email')}
        isGood={!errors.email}
        onChange={(event) => {
          write({ email: event.target.value });
          setIsOpen(true);
        }}
        onBlur={() => {
          if (draft.email) check('email');
        }}
      />

      <div
        inert={!isOpen}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-700 ease-out-expo motion-reduce:transition-none',
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        {/* Room at the sides, so the rings around a focused field are not cut off. */}
        <div className="-mx-2 min-h-0 overflow-hidden px-2">
          <div className="flex items-center gap-4 pt-9">
            <span className="h-px flex-1 bg-border" />
            <span className="sr-only">{form.optional}</span>
            <Note className="-rotate-2">{form.optionalNote}</Note>
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="mt-6">
            <PriceSlider value={draft.price} onChange={(price) => write({ price })} />
          </div>
          <div className="mt-8 pb-3">
            <label htmlFor={feedbackId} className="text-sm font-medium">
              {form.feedback}
            </label>
            <textarea
              id={feedbackId}
              name="feedback"
              rows={2}
              maxLength={WAITLIST_LIMITS.feedbackMax}
              value={draft.feedback}
              placeholder={form.feedbackPlaceholder}
              aria-invalid={feedbackError ? true : undefined}
              onChange={(event) => write({ feedback: event.target.value })}
              className="mt-2 field-sizing-content max-h-48 min-h-20 w-full resize-none rounded-xl bg-muted px-4 py-3 text-base leading-relaxed transition-shadow outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-foreground"
            />
            {feedbackError ? <p className="mt-2 text-sm text-destructive">{feedbackError}</p> : null}
          </div>
        </div>
      </div>

      {/* Hidden from people and assistive technology. Only bots fill it in. The name means nothing, so a
          browser does not fill it in for somebody either. */}
      <input
        type="text"
        name="folix-trap"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={waitlist.trap}
        onChange={(event) => waitlist.setTrap(event.target.value)}
        className="absolute -left-[9999px] size-px opacity-0"
      />
    </div>
  );
}

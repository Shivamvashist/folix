'use client';

import { type RefObject, useLayoutEffect, useRef } from 'react';

import type { MessageLook } from './look';

type ThankYouProps = {
  /** The owner's first name, or empty. */
  to: string;
  /** The address the visitor left, or empty. */
  email: string;
  look: Required<MessageLook>;
  /** The form this takes the place of. */
  form: RefObject<HTMLFormElement | null>;
  onAgain: () => void;
};

/** Lies over the finished form, so the page around it does not move. */
export function ThankYou({ to, email, look, form, onAgain }: ThankYouProps) {
  const again = useRef<HTMLButtonElement>(null);

  // The form is about to go, and focus would go with it.
  useLayoutEffect(() => {
    if (form.current?.contains(document.activeElement)) again.current?.focus({ preventScroll: true });
  }, [form]);

  return (
    <div className="col-start-1 row-start-1 flex min-w-0 animate-rise flex-col items-start justify-center gap-2 px-1 [animation-duration:500ms] motion-reduce:animate-none">
      <p className="text-xl leading-snug font-semibold">Sent. {to || 'They'} will see it soon.</p>
      <p className={`[overflow-wrap:anywhere] ${look.small}`}>
        {email ? `If they reply, it will come to ${email}.` : 'You left no email, so they cannot write back.'}
      </p>
      <button
        ref={again}
        type="button"
        onClick={onAgain}
        className="min-h-11 cursor-pointer text-base font-medium underline decoration-current/40 underline-offset-4 outline-none hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
      >
        Write another
      </button>
    </div>
  );
}

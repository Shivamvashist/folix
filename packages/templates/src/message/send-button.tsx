'use client';

import { useAnimate, useReducedMotion } from 'motion/react';
import { type ButtonHTMLAttributes, type ReactNode, useEffect } from 'react';

import type { MessageState } from './use-message-form';

/**
 * What every send button is told. There are four, and a template picks the one that fits it:
 * `FoldSend`, `StampSend`, `PullSend` and `SignalSend`. Each shows what is really going on: it
 * works while the message is on its way, and only says "Sent" once it has arrived.
 */
export type SendProps = {
  state: MessageState;
  /** Counts the times a message was refused. */
  refusals: number;
  /** In the editor, and until the page is ready to send. */
  isDisabled: boolean;
  /** Who it goes to and who it is from: first names, as far as they are known. */
  to: string;
  from: string;
  /** When the message went out. */
  at: Date | null;
  /** Corners, font and width. Colours come from the accent, or from `--send` and `--send-ink`. */
  className?: string;
};

const SEND_LABEL = 'Send message';
/** The accent, unless the template says otherwise. */
export const SEND_FILL = 'bg-[var(--send,var(--t-accent))] text-[color:var(--send-ink,var(--t-on-accent))]';
export const SEND_FILL_VALUE = 'var(--send, var(--t-accent))';

type SendButtonProps = {
  /** What the button was told. Only the part that every one of them needs is read here. */
  send: SendProps;
  className: string;
  /** For the one button that can also be dragged. */
  handlers?: Pick<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onClick'
  >;
  children: ReactNode;
};

/** What the four share: a real submit button with one plain name, which shakes when refused. */
export function SendButton({ send, className, handlers, children }: SendButtonProps) {
  const { state, refusals, isDisabled } = send;
  const shouldReduceMotion = useReducedMotion();
  const [button, animate] = useAnimate<HTMLButtonElement>();

  useEffect(() => {
    if (refusals === 0 || shouldReduceMotion) return;
    void animate(button.current, { x: [0, -7, 6, -4, 2, 0] }, { duration: 0.4 });
  }, [refusals, shouldReduceMotion, animate, button]);

  return (
    <button
      ref={button}
      type="submit"
      disabled={isDisabled}
      aria-disabled={state === 'sending' || state === 'sent' || undefined}
      {...handlers}
      className={`group/send relative inline-flex h-13 max-w-full cursor-pointer items-center justify-center text-base font-semibold whitespace-nowrap outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current disabled:cursor-default ${className} ${send.className ?? 'rounded-xl'}`}
    >
      <span className="sr-only">{SEND_LABEL}</span>
      {/* No box of its own, but it hands on the corners. */}
      <span aria-hidden="true" className="contents [border-radius:inherit]">
        {children}
      </span>
    </button>
  );
}

type CaptionProps = {
  state: MessageState;
  /** While the button acts something out in their place, its words step aside. */
  isAway?: boolean;
  className?: string;
};

/** The words on the button. All of them are always there, so its width never changes. */
export function Caption({ state, isAway = false, className = '' }: CaptionProps) {
  const isSent = state === 'sent' || state === 'done';
  const shown = isSent ? 'Sent' : state === 'sending' ? 'Sending' : SEND_LABEL;
  return (
    <span className={`grid justify-items-center ${className}`}>
      {[SEND_LABEL, 'Sending', 'Sent'].map((text) => (
        <span
          key={text}
          className={`col-start-1 row-start-1 inline-flex items-center gap-2 transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-none ${
            text === shown && !(isAway && state === 'sending') ? '' : 'translate-y-1.5 opacity-0'
          }`}
        >
          {text}
          {text === 'Sent' ? <Tick isDrawn={isSent} /> : null}
        </span>
      ))}
    </span>
  );
}

function Tick({ isDrawn }: { isDrawn: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
    >
      <path
        d="m3 8.500 3.400 3.300L13 4.800"
        pathLength={1}
        strokeDasharray="1"
        strokeDashoffset={isDrawn ? 0 : 1}
        className="transition-[stroke-dashoffset] delay-150 duration-300 ease-out motion-reduce:transition-none"
      />
    </svg>
  );
}

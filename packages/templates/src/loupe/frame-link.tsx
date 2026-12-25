'use client';

import { useEffect, useState } from 'react';

import { toFrameNumber } from './sheet-face';
import { FOCUS } from './style';

const SHOW_MS = 1500;

/**
 * The frame number beside a piece of text. Pressing it copies a link straight to that piece, and
 * a light runs across to say so.
 */
export function FrameLink({ index, targetId, title }: { index: number; targetId: string; title: string }) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = window.setTimeout(() => setIsCopied(false), SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [isCopied]);

  async function handleCopy() {
    const { origin, pathname, search } = window.location;
    try {
      await navigator.clipboard.writeText(`${origin}${pathname}${search}#${targetId}`);
      setIsCopied(true);
    } catch {
      // No permission for the clipboard: the address bar still gets the link to copy by hand.
      window.location.hash = targetId;
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={`Copy a link to ${title}`}
      className={`group/frame relative grid h-9 w-7.5 shrink-0 place-items-center overflow-hidden rounded-[3px] bg-[oklch(0.27_0.055_264)] text-[0.8rem] leading-none text-[oklch(0.955_0.016_245)] transition-transform duration-150 ease-out active:scale-95 motion-reduce:transition-none ${FOCUS}`}
    >
      <span
        aria-hidden="true"
        className={`transition-[translate,opacity] duration-200 ease-out group-hover/frame:-translate-y-2 group-hover/frame:opacity-0 group-focus-visible/frame:-translate-y-2 group-focus-visible/frame:opacity-0 motion-reduce:transition-none ${isCopied ? '-translate-y-2 opacity-0' : ''}`}
      >
        {toFrameNumber(index)}
      </span>
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`absolute size-4 translate-y-2 opacity-0 transition-[translate,opacity] duration-200 ease-out group-hover/frame:translate-y-0 group-hover/frame:opacity-100 group-focus-visible/frame:translate-y-0 group-focus-visible/frame:opacity-100 motion-reduce:transition-none ${isCopied ? 'translate-y-0 opacity-100' : ''}`}
      >
        {isCopied ? (
          <path d="M3.5 8.5 L6.5 11.5 L12.5 4.8" />
        ) : (
          <path d="M6.6 9.4 L9.4 6.6 M7.2 4.6 L8.6 3.2 a2.6 2.6 0 0 1 3.7 3.7 L10.9 8.3 M8.8 11.4 L7.4 12.8 a2.6 2.6 0 0 1 -3.7 -3.7 L5.1 7.7" />
        )}
      </svg>
      {isCopied ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-sweep bg-[linear-gradient(100deg,transparent_30%,var(--t-accent)_50%,transparent_70%)] opacity-0 motion-reduce:hidden"
        />
      ) : null}
      <span role="status" className="sr-only">
        {isCopied ? 'Link copied' : ''}
      </span>
    </button>
  );
}

'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

type ScaledPreviewProps = {
  children: ReactNode;
  /** Class that loads the template fonts, from the server. */
  fontClassName: string;
  className?: string;
};

/** The width the preview is laid out at before being scaled down to fit its frame. */
const PREVIEW_WIDTH = 1200;

/**
 * A real template, laid out at desktop width and scaled down to fit its frame, like a
 * thumbnail that is never out of date. Not interactive and hidden from assistive technology:
 * the surrounding card describes it.
 */
export function ScaledPreview({ children, fontClassName, className }: ScaledPreviewProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width / PREVIEW_WIDTH);
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={frameRef}
      aria-hidden="true"
      inert
      className={cn(
        'relative aspect-[4/3] overflow-hidden rounded-2xl border border-border',
        fontClassName,
        className,
      )}
    >
      <div
        className="pointer-events-none absolute top-0 left-0 origin-top-left"
        style={{ width: PREVIEW_WIDTH, transform: `scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';

import { getPortfolioPreviewRoute } from '@/config/routes';
import { cn } from '@/lib/utils';

/** The window the page thinks it is in. Its shape is the shape of the frame here. */
const WIDTH = 1280;
const HEIGHT = 800;

/**
 * The top of a portfolio's draft, small: the real page in a frame, so it is never out of date and
 * brings only its own template. Not interactive and hidden from assistive technology: the card
 * around it says what it is. Give it the draft's version as its `key`.
 */
export function PagePeek({ portfolioId, className }: { portfolioId: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width / WIDTH);
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={box}
      aria-hidden="true"
      inert
      style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
      className={cn('pointer-events-none relative overflow-hidden bg-muted', className)}
    >
      {isLoaded ? null : <div className="absolute inset-0 animate-pulse bg-muted" />}
      {scale > 0 ? (
        <iframe
          title="Your page, small"
          src={getPortfolioPreviewRoute(portfolioId)}
          loading="lazy"
          tabIndex={-1}
          scrolling="no"
          onLoad={() => setIsLoaded(true)}
          width={WIDTH}
          height={HEIGHT}
          style={{ transform: `scale(${scale})` }}
          className={cn(
            'absolute top-0 left-0 max-w-none origin-top-left border-0 transition-opacity duration-500',
            !isLoaded && 'opacity-0',
          )}
        />
      ) : null}
    </div>
  );
}

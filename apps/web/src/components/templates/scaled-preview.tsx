'use client';

import { motion, type MotionValue, useMotionValue, useTransform } from 'motion/react';
import { type ReactNode, useEffect, useRef } from 'react';

import { type PreviewStart, useLiveSlot } from '@/components/templates/use-live-slot';
import { useStickyInPreview } from '@/components/templates/use-sticky-in-preview';
import { cn } from '@/lib/utils';

type ScaledPreviewProps = {
  children: ReactNode;
  /** Class that loads the template fonts, when nothing around the preview has it already. */
  fontClassName?: string;
  /** How far down the page to look, 0 to 1. Leave out for a preview that stays at the top. */
  progress?: MotionValue<number>;
  /** Behind the page, so it shows until the page is there: a picture of it, or `PreviewLoading`. */
  backdrop?: ReactNode;
  /** When the real page is built. By default it takes its turn once it is near the screen. */
  start?: PreviewStart;
  className?: string;
};

/** The width the preview is laid out at before being scaled down to fit its frame. */
const PREVIEW_WIDTH = 1200;

/** A short page still fills the 4:3 frame. */
const PREVIEW_MIN_HEIGHT = 900;

/**
 * A real template, laid out at desktop width and scaled down to fit its frame, like a
 * thumbnail that is never out of date. Not interactive and hidden from assistive technology:
 * the surrounding card describes it. It is only there while it is near the screen, because a
 * gallery of whole pages is a lot to build and to keep.
 */
export function ScaledPreview({
  children,
  fontClassName,
  progress,
  backdrop,
  start = 'wait',
  className,
}: ScaledPreviewProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const isLive = useLiveSlot(frameRef, start);
  const scale = useMotionValue(0.3);
  /** How many pixels of the scaled page lie below the frame. */
  const hidden = useMotionValue(0);
  const still = useMotionValue(0);
  const depth = progress ?? still;
  const y = useTransform([depth, hidden], ([at = 0, below = 0]: number[]) => -at * below);
  useStickyInPreview(pageRef, y, scale);

  useEffect(() => {
    const frame = frameRef.current;
    const page = pageRef.current;
    if (!frame || !page) return;
    const observer = new ResizeObserver(() => {
      const next = frame.clientWidth / PREVIEW_WIDTH;
      scale.set(next);
      hidden.set(Math.max(0, page.offsetHeight * next - frame.clientHeight));
    });
    observer.observe(frame);
    observer.observe(page);
    return () => observer.disconnect();
  }, [hidden, scale]);

  return (
    <div
      ref={frameRef}
      aria-hidden="true"
      inert
      data-live={isLive || undefined}
      className={cn(
        'group/preview relative aspect-[4/3] overflow-hidden rounded-2xl border border-border',
        fontClassName,
        className,
      )}
    >
      {backdrop}
      <motion.div
        ref={pageRef}
        className="pointer-events-none absolute top-0 left-0 grid origin-top-left"
        style={{ width: PREVIEW_WIDTH, minHeight: PREVIEW_MIN_HEIGHT, scale, y }}
      >
        {isLive ? children : null}
      </motion.div>
    </div>
  );
}

'use client';

import { motion } from 'motion/react';
import type { ReactNode } from 'react';

import { REDUCED_MOTION, useMediaQuery } from '@/hooks/use-media-query';
import { cn } from '@/lib/utils';

type DraggableFloatProps = {
  children: ReactNode;
  /** Position and size classes. The element is absolutely positioned by its parent's rules. */
  className?: string;
  /** Resting tilt in degrees. */
  rotate?: number;
  /** Seconds before it appears, to stagger a group. */
  delay?: number;
  /** Seconds of offset for the idle bob, so a group does not move in unison. */
  bobDelay?: number;
};

/** A mouse or trackpad. On touch screens dragging would hijack page scrolling. */
const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

/**
 * A decorative card that bobs gently, can be picked up and dragged, and springs back to its
 * place when released. Decorative only: hidden from assistive technology and not focusable.
 */
export function DraggableFloat({
  children,
  className,
  rotate = 0,
  delay = 0,
  bobDelay = 0,
}: DraggableFloatProps) {
  const shouldReduceMotion = useMediaQuery(REDUCED_MOTION);
  const hasFinePointer = useMediaQuery(FINE_POINTER_QUERY);
  const canDrag = hasFinePointer && !shouldReduceMotion;

  return (
    <motion.div
      aria-hidden="true"
      className={cn('select-none', canDrag && 'cursor-grab touch-none active:cursor-grabbing', className)}
      style={{ rotate }}
      initial={{ opacity: 0, scale: 0.82 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={
        shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 140, damping: 16, delay }
      }
      drag={canDrag}
      dragSnapToOrigin
      dragElastic={0.22}
      dragTransition={{ bounceStiffness: 240, bounceDamping: 13 }}
      whileHover={canDrag ? { scale: 1.03 } : undefined}
      whileDrag={{ scale: 1.07, rotate: 0, zIndex: 30 }}
    >
      {/* The bob lives on an inner element so it never fights the drag transform. */}
      <div className="animate-bob" style={{ animationDelay: `${bobDelay}s` }}>
        {children}
      </div>
    </motion.div>
  );
}

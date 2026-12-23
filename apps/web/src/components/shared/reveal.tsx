'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Seconds to wait after the element enters the viewport. Use it to stagger siblings. */
  delay?: number;
  /** Render as a list item when the parent is a list. */
  as?: 'div' | 'li';
};

/**
 * Fades and lifts its children into place the first time they scroll into view. With reduced
 * motion the same markup renders and simply appears, with no movement: rendering different
 * markup there would not match the server HTML, and the hidden starting style would stay.
 */
export function Reveal({ children, className, delay = 0, as = 'div' }: RevealProps) {
  const shouldReduceMotion = useReducedMotion();
  const Component = as === 'li' ? motion.li : motion.div;

  return (
    <Component
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { type: 'spring', stiffness: 90, damping: 20, mass: 0.9, delay }
      }
    >
      {children}
    </Component>
  );
}

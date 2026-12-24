'use client';

import { motion, useReducedMotion } from 'motion/react';

/**
 * A name afloat: each letter rides the water at its own pace and dips when the pointer passes
 * over it. The soft shadow far below the letters is what lifts them off the pond floor. Screen
 * readers get the name as one piece of text.
 */
export function FloatingName({ name }: { name: string }) {
  const shouldReduceMotion = useReducedMotion();
  const words = name.trim().split(/\s+/);
  let count = 0;

  return (
    <>
      <span className="sr-only">{name}</span>
      <span aria-hidden="true">
        {words.map((word, wordIndex) => (
          <span key={wordIndex}>
            {wordIndex > 0 ? ' ' : null}
            <span className="inline-block max-w-full">
              {[...word].map((letter, index) => {
                const at = count++;
                return (
                  <motion.span
                    key={index}
                    whileHover={shouldReduceMotion ? undefined : { y: 10, rotate: at % 2 ? 5 : -5 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 9 }}
                    className="inline-block"
                  >
                    <span
                      className="inline-block animate-bob motion-reduce:animate-none"
                      style={{
                        animationDelay: `${(at % 7) * -0.85}s`,
                        animationDuration: `${6 + (at % 3)}s`,
                      }}
                    >
                      {letter}
                    </span>
                  </motion.span>
                );
              })}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}

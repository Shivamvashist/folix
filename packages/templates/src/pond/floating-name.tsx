'use client';

import { motion, useReducedMotion } from 'motion/react';

/** Scripts whose letters stand alone. In others they join up, so a word has to stay whole. */
const STANDS_ALONE =
  /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Common}\p{Script=Inherited}]+$/u;

/** The parts of a word that can move by themselves. An accent stays with its letter. */
function toLetters(word: string): string[] {
  if (!STANDS_ALONE.test(word)) return [word];
  return Array.from(new Intl.Segmenter().segment(word), ({ segment }) => segment);
}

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
              {toLetters(word).map((letter, index) => {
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

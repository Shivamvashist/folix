'use client';

import { AnimatePresence, motion, useIsPresent } from 'motion/react';
import { type ReactNode, useEffect, useState } from 'react';

import {
  type Arrangement,
  CV_ARRANGEMENT,
  type BlockId,
  type SheetTone,
  type BuildLook,
  TRIED_ON,
} from '@/components/tastes/looks';
import { cn } from '@/lib/utils';

/** How long the build takes from the first move to the page opening. */
export const BUILD_MS = 2100;
/** When each new arrangement starts, counted from the CV lying still. */
const MOVES_MS = [160, 780, 1380] as const;

const SETTLE = { type: 'spring', stiffness: 260, damping: 27, mass: 0.9 } as const;
const OPEN = { type: 'spring', stiffness: 210, damping: 30 } as const;

const SHEET_TONES: Record<SheetTone, string> = {
  paper: 'bg-inverse-foreground',
  night: 'bg-inverse',
  brand: 'bg-brand',
};

/** Paper stays light in the dark theme too: the templates it turns into do not follow the app's theme. */
const INK = {
  paper: {
    strong: 'bg-inverse',
    soft: 'bg-inverse/20',
    photo: 'bg-brand',
    card: 'bg-inverse/8',
    name: 'text-inverse',
  },
  night: {
    strong: 'bg-inverse-foreground',
    soft: 'bg-inverse-muted/40',
    photo: 'bg-transparent',
    card: 'bg-inverse-muted/20',
    name: 'text-inverse-foreground',
  },
  brand: {
    strong: 'bg-brand-foreground',
    soft: 'bg-brand-foreground/30',
    photo: 'bg-brand-foreground/15',
    card: 'bg-brand-foreground/10',
    name: 'text-brand-foreground',
  },
} as const satisfies Record<SheetTone, Record<string, string>>;

const BLOCKS: readonly { id: BlockId; ink: 'strong' | 'soft' | 'card'; radius: number }[] = [
  { id: 'cardA', ink: 'card', radius: 8 },
  { id: 'cardB', ink: 'card', radius: 8 },
  { id: 'cardC', ink: 'card', radius: 8 },
  { id: 'lineA', ink: 'soft', radius: 4 },
  { id: 'lineB', ink: 'soft', radius: 4 },
  { id: 'role', ink: 'soft', radius: 4 },
  { id: 'button', ink: 'strong', radius: 99 },
];

/** Percent of a 16:10 sheet's height, held back by the width, so the name fits a tall phone too. */
const letters = (size: number) => `min(${size}cqh, ${size * 0.625}cqw)`;

type Move = { tone: SheetTone; arrangement: Arrangement; caption: string };

/** Names longer than this are set smaller, so they stay on the sheet. */
const EASY_NAME = 7;

type BuildSheetProps = {
  /** Where it ends: see `getBuildLook`. */
  look: BuildLook;
  /** Whose page it is. One word reads best. */
  name: string;
  /** Fills the square of the face: a picture, or a letter. */
  photo: ReactNode;
  words: {
    /** Taking the paper apart, trying looks on, and the one that fits. */
    captions: readonly [string, string, string];
    /** Said once to a screen reader. */
    status: string;
  };
};

/**
 * The CV becoming a website: the same name, face and blocks, moved. They leave the page of text, try two looks
 * on, and end up roughly where the chosen template has them. When this leaves the screen the sheet
 * opens to the whole window and the real page, already behind it, takes over.
 */
export function BuildSheet({ look, name: shownName, photo: face, words }: BuildSheetProps) {
  const [step, setStep] = useState(0);
  const isPresent = useIsPresent();

  useEffect(() => {
    const timers = MOVES_MS.map((ms, index) => setTimeout(() => setStep(index + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, []);

  const [cut, tryOn, fits] = words.captions;
  const moves: Move[] = [
    { tone: 'paper', arrangement: CV_ARRANGEMENT, caption: cut },
    ...TRIED_ON.map((tried, index) => ({ ...tried, caption: index === 0 ? cut : tryOn })),
    { tone: look.tone, arrangement: look.arrangement, caption: fits },
  ];
  const move = moves[Math.min(step, moves.length - 1)] ?? moves[0];
  if (!move) return null;
  const { name, photo } = move.arrangement;

  return (
    <motion.div
      data-theme="dark"
      className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-8 pt-18 text-foreground"
      exit={{ opacity: 0, transition: { delay: 0.42, duration: 0.35 } }}
    >
      <motion.div
        layout
        aria-hidden="true"
        transition={isPresent ? SETTLE : OPEN}
        style={{ borderRadius: isPresent ? 18 : 30 }}
        className={cn(
          '[container-type:size] relative shrink-0 overflow-hidden shadow-lift ring-1 ring-border transition-colors duration-300',
          SHEET_TONES[move.tone],
          isPresent
            ? step === 0
              ? 'aspect-[8.5/11] h-[min(24rem,52svh)]'
              : 'aspect-[16/10] w-[min(88vw,42rem)]'
            : 'fixed inset-x-0 top-20 bottom-0 sm:top-21',
        )}
      >
        {BLOCKS.map((piece, index) => {
          const [x, y, width, height] = move.arrangement[piece.id];
          return (
            <motion.span
              key={piece.id}
              layout
              transition={{ ...(isPresent ? SETTLE : OPEN), delay: isPresent ? index * 0.012 : 0 }}
              animate={{ opacity: isPresent ? 1 : 0 }}
              style={{
                left: `${x}%`,
                top: `${y}%`,
                width: `${width}%`,
                height: `${height}%`,
                borderRadius: piece.radius,
              }}
              className={cn('absolute transition-colors duration-300', INK[move.tone][piece.ink])}
            />
          );
        })}
        <motion.span
          layout
          transition={isPresent ? SETTLE : OPEN}
          animate={{ opacity: isPresent ? 1 : 0 }}
          style={{ left: `${photo[0]}%`, top: `${photo[1]}%`, width: `${photo[2]}%`, borderRadius: 14 }}
          className={cn(
            'absolute aspect-square overflow-hidden transition-colors duration-300',
            INK[move.tone].photo,
          )}
        >
          {face}
        </motion.span>
        <motion.span
          layout
          transition={isPresent ? SETTLE : OPEN}
          animate={{ opacity: isPresent ? 1 : 0 }}
          style={{
            left: `${name[0]}%`,
            top: `${name[1]}%`,
            fontSize: letters(name[2] * Math.min(1, EASY_NAME / shownName.length)),
          }}
          className={cn(
            'absolute font-display leading-none font-semibold tracking-tighter whitespace-nowrap transition-colors duration-300',
            INK[move.tone].name,
          )}
        >
          {shownName}
        </motion.span>
      </motion.div>

      <div aria-hidden="true" className={cn('flex flex-col items-center gap-4', !isPresent && 'invisible')}>
        <div className="relative flex h-6 w-64 justify-center overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={move.caption}
              initial={{ y: '110%' }}
              animate={{ y: 0 }}
              exit={{ y: '-110%' }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-lg leading-6 font-semibold tracking-tight whitespace-nowrap"
            >
              {move.caption}
            </motion.p>
          </AnimatePresence>
        </div>
        <div className="h-1 w-40 overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full origin-left rounded-full bg-foreground"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: BUILD_MS / 1000, ease: [0.5, 0, 0.2, 1] }}
          />
        </div>
      </div>
      <p role="status" className="sr-only">
        {words.status}
      </p>
    </motion.div>
  );
}

'use client';

import { FileText } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { type ReactNode, useEffect, useState } from 'react';

import { REDUCED_MOTION, useMediaQuery } from '@/hooks/use-media-query';

type CvScannerProps = {
  fileName: string;
  /** True while reading. When false the beam stops and the page settles. */
  isScanning: boolean;
  /** White paper in the dark theme too. */
  isPaper?: boolean;
  /** What is written on the page. Without it the page shows grey lines: a real CV is never displayed. */
  children?: ReactNode;
};

const STATUS_LINES = [
  'Reading your CV',
  'Finding your name and role',
  'Looking for your experience',
  'Picking out your skills',
  'Gathering your links',
  'Checking it against the page',
  'Long CVs take a few seconds more',
];

/** Slow enough to read. The last line stays until the reading is done. */
const STATUS_MS = 1500;

/** Skeleton line widths that look like a real CV: a header, then paragraphs. */
const LINES = [
  'w-1/2',
  'w-1/3',
  'w-0',
  'w-full',
  'w-11/12',
  'w-4/5',
  'w-0',
  'w-2/5',
  'w-full',
  'w-10/12',
  'w-full',
  'w-3/4',
  'w-0',
  'w-1/3',
  'w-11/12',
  'w-5/6',
];

/**
 * A sheet of paper with a scanning beam sweeping over it. The lines brighten as the beam
 * passes. Decorative: the status text says what is happening for screen readers.
 */
export function CvScanner({ fileName, isScanning, isPaper = false, children }: CvScannerProps) {
  const shouldReduceMotion = useMediaQuery(REDUCED_MOTION);
  const [statusIndex, setStatusIndex] = useState(0);

  useEffect(() => {
    if (!isScanning) return;
    const next = () => setStatusIndex((index) => Math.min(index + 1, STATUS_LINES.length - 1));
    const timer = setInterval(next, STATUS_MS);
    return () => {
      clearInterval(timer);
      setStatusIndex(0);
    };
  }, [isScanning]);

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[17rem]">
        {/* Scanner frame corners */}
        <span
          aria-hidden="true"
          className="absolute -top-3 -left-3 size-6 rounded-tl-xl border-t-2 border-l-2 border-foreground"
        />
        <span
          aria-hidden="true"
          className="absolute -top-3 -right-3 size-6 rounded-tr-xl border-t-2 border-r-2 border-foreground"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-3 -left-3 size-6 rounded-bl-xl border-b-2 border-l-2 border-foreground"
        />
        <span
          aria-hidden="true"
          className="absolute -right-3 -bottom-3 size-6 rounded-br-xl border-r-2 border-b-2 border-foreground"
        />

        <motion.div
          aria-hidden="true"
          data-theme={isPaper ? 'light' : undefined}
          className="relative aspect-[8.5/11] overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-lift"
          initial={{ opacity: 0, y: 24, rotate: -3 }}
          animate={{ opacity: 1, y: 0, rotate: isScanning ? 0 : -2 }}
          transition={{ type: 'spring', stiffness: 160, damping: 18 }}
        >
          <p className="flex items-center gap-1.5 truncate font-mono text-[0.65rem] text-muted-foreground">
            <FileText className="size-3.5 shrink-0" />
            {fileName}
          </p>
          {children ?? (
            <div className="mt-5 space-y-2.5">
              {LINES.map((width, index) =>
                width === 'w-0' ? (
                  <div key={index} className="h-2" />
                ) : (
                  <motion.div
                    key={index}
                    className={`h-2 rounded-full bg-muted-foreground/20 ${width}`}
                    animate={
                      isScanning && !shouldReduceMotion
                        ? { opacity: [0.5, 1, 0.5] }
                        : { opacity: isScanning ? 0.7 : 1 }
                    }
                    transition={{ duration: 1.8, repeat: isScanning ? Infinity : 0, delay: index * 0.09 }}
                  />
                ),
              )}
            </div>
          )}

          {/* The beam */}
          <AnimatePresence>
            {isScanning && !shouldReduceMotion ? (
              <motion.div
                key="beam"
                className="pointer-events-none absolute inset-x-0 h-24"
                initial={{ top: '-25%', opacity: 0 }}
                animate={{ top: ['-25%', '100%'], opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{
                  top: { duration: 1.8, repeat: Infinity, ease: 'easeInOut', repeatType: 'reverse' },
                }}
              >
                <div className="h-full bg-gradient-to-b from-transparent via-brand/35 to-transparent" />
                <div className="absolute inset-x-0 top-1/2 h-0.5 bg-brand shadow-[0_0_16px_2px_var(--brand)]" />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Said once, not with every line. */}
      <p role="status" className="sr-only">
        {isScanning ? 'Reading your CV. This can take up to a minute.' : 'Done reading'}
      </p>
      <div aria-hidden="true" className="mt-10 h-7">
        <AnimatePresence mode="wait">
          <motion.p
            key={isScanning ? statusIndex : 'done'}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="font-mono text-sm text-muted-foreground"
          >
            {isScanning ? `${STATUS_LINES[statusIndex]}...` : 'Done reading'}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}

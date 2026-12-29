'use client';

import {
  AnimatePresence,
  motion,
  type MotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { type ReactNode, useRef, useState } from 'react';

import { Container } from '@/components/layout/container';
import { PROCESS_CARDS } from '@/components/marketing/process-cards';
import { PROCESS } from '@/content/marketing';
import { cn } from '@/lib/utils';
import { REDUCED_MOTION, useMediaQuery } from '@/hooks/use-media-query';

const STEPS = PROCESS.steps;
/** Scroll distance given to each step, in viewport heights. */
const VH_PER_STEP = 70;
/** Vertical gap between neighbouring cards in the stack, in pixels. */
const CARD_SPACING = 215;
/** How far a neighbouring card tilts away, in degrees per step of distance. */
const TILT_PER_STEP = 42;

const CARD_SHELL = 'rounded-3xl border border-border bg-card p-6 shadow-lift sm:p-8';

/**
 * The five steps as a stack of cards on a drum. Scrolling turns the drum: the current step
 * faces you, and its neighbours tilt away above and below. The section pins while it turns.
 */
export function ProcessStack() {
  const shouldReduceMotion = useMediaQuery(REDUCED_MOTION);
  if (shouldReduceMotion) return <ProcessList />;
  return <ScrollingStack />;
}

function ScrollingStack() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
  const rawPosition = useTransform(scrollYProgress, [0, 1], [0, STEPS.length - 1]);
  const position = useSpring(rawPosition, { stiffness: 140, damping: 26, mass: 0.35 });

  useMotionValueEvent(position, 'change', (value) => {
    const next = Math.min(STEPS.length - 1, Math.max(0, Math.round(value)));
    setActiveIndex((current) => (current === next ? current : next));
  });

  const activeStep = STEPS[activeIndex] ?? STEPS[0];

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      aria-labelledby="process-title"
      className="relative bg-muted/50"
      style={{ height: `${STEPS.length * VH_PER_STEP + 100}vh` }}
    >
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden pt-24 pb-8">
        <Container className="flex min-h-0 flex-1 flex-col gap-6 lg:grid lg:grid-cols-[0.8fr_1.25fr_0.45fr] lg:items-center lg:gap-10">
          <div className="min-h-48 lg:min-h-0">
            <p className="eyebrow">{PROCESS.eyebrow}</p>
            <h2 id="process-title" className="sr-only">
              {PROCESS.title}
            </h2>

            <div aria-hidden="true" className="mt-4 lg:mt-8">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeStep.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                >
                  <p className="font-display text-6xl leading-none font-semibold tracking-tighter text-muted-foreground/50 tabular-nums lg:text-8xl">
                    {String(activeIndex + 1).padStart(2, '0')}
                  </p>
                  <p className="mt-3 font-display text-4xl leading-none font-semibold tracking-tight lg:mt-6 lg:text-6xl">
                    {activeStep.name}
                  </p>
                  <p className="mt-3 max-w-xs leading-relaxed text-muted-foreground lg:mt-5">
                    {activeStep.description}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="relative min-h-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_16%,black_88%,transparent)] lg:h-full lg:overflow-visible lg:[mask-image:none]"
          >
            {STEPS.map((step, index) => (
              <StackCard key={step.id} index={index} position={position}>
                {PROCESS_CARDS[step.id]()}
              </StackCard>
            ))}
          </div>

          <div aria-hidden="true" className="hidden flex-col items-end gap-6 lg:flex">
            <p className="eyebrow [writing-mode:vertical-rl]">{PROCESS.aside}</p>
            <ol className="flex flex-col gap-2">
              {STEPS.map((step, index) => (
                <li
                  key={step.id}
                  className={cn(
                    'h-8 w-0.5 rounded-full transition-colors duration-300',
                    index === activeIndex ? 'bg-foreground' : 'bg-border',
                  )}
                />
              ))}
            </ol>
          </div>
        </Container>
      </div>

      {/* The same content as plain text, for screen readers and search engines. */}
      <ol className="sr-only">
        {STEPS.map((step) => (
          <li key={step.id}>
            <h3>{step.name}</h3>
            <p>{step.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

type StackCardProps = {
  index: number;
  position: MotionValue<number>;
  children: ReactNode;
};

function StackCard({ index, position, children }: StackCardProps) {
  // Distance from the card facing the viewer: 0 is centred, negative is above, positive below.
  const distance = useTransform(position, (value) => index - value);
  const y = useTransform(distance, (d) => d * CARD_SPACING);
  const rotateX = useTransform(distance, (d) => Math.max(-78, Math.min(78, d * TILT_PER_STEP)));
  const scale = useTransform(distance, (d) => 1 - Math.min(Math.abs(d), 3) * 0.07);
  const opacity = useTransform(distance, (d) => Math.max(0, 1 - Math.max(0, Math.abs(d) - 1.4) * 1.1));
  const filter = useTransform(distance, (d) => `blur(${Math.min(Math.abs(d) * 2.6, 9).toFixed(2)}px)`);
  const zIndex = useTransform(distance, (d) => 10 - Math.round(Math.abs(d)));

  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <motion.div
        className={cn(CARD_SHELL, 'w-full max-w-[30rem] will-change-transform')}
        style={{ y, rotateX, scale, opacity, filter, zIndex, transformPerspective: 1300 }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/** Reduced motion: the same steps as a plain, readable list of cards. */
function ProcessList() {
  return (
    <section id="how-it-works" aria-labelledby="process-title" className="bg-muted/50 py-20 sm:py-28">
      <Container>
        <p className="eyebrow">{PROCESS.eyebrow}</p>
        <h2 id="process-title" className="mt-4 max-w-2xl font-display text-title font-semibold">
          {PROCESS.title}
        </h2>
        <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.id} className={CARD_SHELL}>
              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                {String(index + 1).padStart(2, '0')}
              </p>
              <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight">{step.name}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{step.description}</p>
              <div aria-hidden="true" className="mt-6 border-t border-border pt-6">
                {PROCESS_CARDS[step.id]()}
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

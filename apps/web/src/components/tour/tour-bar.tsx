import { ArrowRight, RotateCcw, SkipForward } from 'lucide-react';
import Link from 'next/link';

import { Logo } from '@/components/brand/logo';
import { LinkButton } from '@/components/shared/link-button';
import { TOUR_EXITS } from '@/components/tour/tour-exits';
import { Button } from '@/components/ui/button';
import { TOUR, type TourEnding } from '@/content/tour';
import { cn } from '@/lib/utils';

export const STEPS = ['drop', 'read', 'taste', 'build', 'page'] as const;
export type TourStep = (typeof STEPS)[number];

type TourBarProps = {
  current: TourStep;
  ending: TourEnding;
  /** Inside the machine the bar is dark too. */
  isInside: boolean;
  /** Missing where there is nothing to skip: the visitor has to choose. */
  onSkip?: () => void;
  onAgain: () => void;
};

/** The pill over the tour: where it is, a way past it, and on the example page what that page is. */
export function TourBar({ current, ending, isInside, onSkip, onAgain }: TourBarProps) {
  const isOnPage = current === 'page';

  return (
    <header
      data-theme={isInside ? 'dark' : undefined}
      className="sticky top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4"
    >
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 rounded-full border border-border/70 bg-background/90 pr-1.5 pl-5 text-foreground shadow-soft backdrop-blur-xl">
        <Link
          href={TOUR_EXITS[ending].home}
          aria-label={TOUR.home}
          className="rounded-full py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Logo />
        </Link>

        {isOnPage ? (
          <p className="min-w-0 truncate text-sm text-muted-foreground max-[359px]:sr-only">
            <span className="sm:hidden">{TOUR.page.shortLabel}</span>
            <span className="hidden sm:inline">{TOUR.page.label}</span>
          </p>
        ) : (
          <ol className="flex items-center gap-1.5 sm:gap-3">
            {STEPS.map((step, index) => (
              <li
                key={step}
                aria-current={step === current ? 'step' : undefined}
                className={cn(
                  'flex items-center gap-1.5 text-sm transition-colors duration-300 sm:gap-3',
                  step === current ? 'font-medium' : 'text-muted-foreground max-sm:sr-only',
                )}
              >
                {index > 0 ? <span aria-hidden="true" className="h-px w-5 bg-border max-sm:hidden" /> : null}
                {TOUR.steps[step]}
              </li>
            ))}
          </ol>
        )}

        <div className="flex items-center gap-1">
          {isOnPage ? (
            <>
              <Button variant="ghost" onClick={onAgain}>
                <RotateCcw aria-hidden="true" />
                <span className="max-sm:sr-only">{TOUR.again}</span>
              </Button>
              <LinkButton href={TOUR_EXITS[ending].cta} variant="brand">
                {TOUR.endings[ending].barCta}
                <ArrowRight aria-hidden="true" className="max-sm:hidden" />
              </LinkButton>
            </>
          ) : (
            <Button variant="ghost" onClick={onSkip} className={cn(!onSkip && 'invisible')}>
              {TOUR.skip}
              <SkipForward aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

import { ArrowRight, RotateCcw, SkipForward } from 'lucide-react';
import Link from 'next/link';

import { Logo } from '@/components/brand/logo';
import { LinkButton } from '@/components/shared/link-button';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { TOUR } from '@/content/tour';
import { cn } from '@/lib/utils';

const STEPS = [TOUR.steps.read, TOUR.steps.build, TOUR.steps.page] as const;

type TourBarProps = {
  /** Which of the three steps is on screen, from 0. */
  current: number;
  onSkip: () => void;
  onReplay: () => void;
};

/** The pill over the tour: where it is, a way past it, and on the example page what that page is. */
export function TourBar({ current, onSkip, onReplay }: TourBarProps) {
  const isOnPage = current === STEPS.length - 1;

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 rounded-full border border-border/70 bg-background/90 pr-1.5 pl-5 shadow-soft backdrop-blur-xl">
        <Link
          href={ROUTES.home}
          aria-label={TOUR.home}
          className="rounded-full py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Logo />
        </Link>

        {isOnPage ? (
          <p className="min-w-0 truncate text-sm text-muted-foreground">
            <span className="sm:hidden">{TOUR.page.shortLabel}</span>
            <span className="hidden sm:inline">{TOUR.page.label}</span>
          </p>
        ) : (
          <ol className="flex items-center gap-1.5 sm:gap-3">
            {STEPS.map((name, index) => (
              <li
                key={name}
                aria-current={index === current ? 'step' : undefined}
                className={cn(
                  'flex items-center gap-1.5 text-sm transition-colors duration-300 sm:gap-3',
                  index === current ? 'font-medium' : 'text-muted-foreground max-sm:sr-only',
                )}
              >
                {index > 0 ? <span aria-hidden="true" className="h-px w-5 bg-border max-sm:hidden" /> : null}
                {name}
              </li>
            ))}
          </ol>
        )}

        <div className="flex items-center gap-1">
          {isOnPage ? (
            <>
              <Button variant="ghost" onClick={onReplay}>
                <RotateCcw aria-hidden="true" />
                <span className="max-sm:sr-only">{TOUR.replay}</span>
              </Button>
              <LinkButton href={ROUTES.login} variant="brand">
                {TOUR.cta}
                <ArrowRight aria-hidden="true" className="max-sm:hidden" />
              </LinkButton>
            </>
          ) : (
            <Button variant="ghost" onClick={onSkip}>
              {TOUR.skip}
              <SkipForward aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

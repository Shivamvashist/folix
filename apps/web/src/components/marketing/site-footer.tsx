import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

import { Logo, LogoMark } from '@/components/brand/logo';
import { DraggableFloat } from '@/components/shared/draggable-float';
import { LinkButton } from '@/components/shared/link-button';
import { ROUTES } from '@/config/routes';
import { SITE } from '@/config/site';
import { FOOTER, NAV_LINKS } from '@/content/marketing';

const LINK =
  'rounded-sm text-[0.95rem] font-medium transition-colors outline-none hover:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50';

/**
 * Two rounded panels (brand on the left, links on the right) with the wordmark set very
 * large and faint underneath, cropped by the bottom of the page.
 */
export function SiteFooter() {
  return (
    <footer className="relative px-3 pt-14 sm:px-5">
      <div className="mx-auto grid max-w-6xl gap-3 lg:grid-cols-[0.42fr_1fr]">
        {/* Brand panel */}
        <div className="relative flex min-h-72 flex-col justify-between overflow-hidden rounded-3xl bg-brand p-7 text-brand-foreground">
          <div aria-hidden="true" className="grain absolute inset-0" />
          <Logo className="relative text-2xl" />
          <div className="relative">
            <p className="font-display text-xl leading-snug font-semibold tracking-tight">
              {FOOTER.taglineLead} <span className="opacity-55">{FOOTER.taglineMuted}</span>
            </p>
            <p aria-hidden="true" className="mt-5 font-hand text-2xl leading-none">
              {FOOTER.brandNote}
            </p>
          </div>
        </div>

        {/* Links panel */}
        <div className="relative flex flex-col justify-between gap-12 rounded-3xl bg-muted p-7">
          <div className="flex flex-wrap gap-x-16 gap-y-8">
            <nav aria-label="Product">
              <p aria-hidden="true" className="font-hand text-xl text-muted-foreground">
                {FOOTER.columns.product}
              </p>
              <ul className="mt-3 space-y-2.5">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={LINK}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Account">
              <p aria-hidden="true" className="font-hand text-xl text-muted-foreground">
                {FOOTER.columns.account}
              </p>
              <ul className="mt-3 space-y-2.5">
                <li>
                  <Link href={ROUTES.login} className={LINK}>
                    {FOOTER.signIn}
                  </Link>
                </li>
                <li>
                  <Link href={ROUTES.login} className={LINK}>
                    {FOOTER.start}
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Legal">
              <p aria-hidden="true" className="font-hand text-xl text-muted-foreground">
                {FOOTER.columns.legal}
              </p>
              <ul className="mt-3 space-y-2.5">
                <li>
                  <Link href={ROUTES.privacy} className={LINK}>
                    {FOOTER.privacy}
                  </Link>
                </li>
                <li>
                  <Link href={ROUTES.terms} className={LINK}>
                    {FOOTER.terms}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <p className="font-mono text-xs text-muted-foreground">
              &copy; {SITE.name}. {FOOTER.credit}
            </p>
            <div className="sm:text-right">
              <p className="font-display text-xl leading-snug font-semibold tracking-tight">
                <span className="text-muted-foreground">{FOOTER.ctaLead}</span>
                <br />
                {FOOTER.ctaStrong}
              </p>
              <LinkButton href={ROUTES.login} className="mt-4">
                {FOOTER.cta}
                <ArrowUpRight aria-hidden="true" />
              </LinkButton>
            </div>
          </div>

          {/* The floating logo tile */}
          <DraggableFloat className="absolute -top-8 right-6 z-10 hidden sm:block" rotate={14} bobDelay={-2}>
            <div className="flex size-28 items-center justify-center rounded-[1.75rem] bg-foreground text-background shadow-lift ring-1 ring-background/20">
              <LogoMark className="size-14" />
            </div>
            <p className="mt-2 -rotate-12 text-center font-hand text-xl leading-none text-muted-foreground">
              {FOOTER.badgeNote}
            </p>
          </DraggableFloat>
        </div>
      </div>

      {/* The oversized wordmark */}
      <div aria-hidden="true" className="overflow-hidden">
        <p className="pointer-events-none mx-auto -mb-[0.24em] max-w-6xl pt-6 text-center font-display text-[clamp(7rem,31vw,26rem)] leading-[0.8] font-semibold tracking-tighter text-foreground/[0.06] select-none">
          folix
        </p>
      </div>
    </footer>
  );
}

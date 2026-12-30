import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

import { Logo } from '@/components/brand/logo';
import { LinkButton } from '@/components/shared/link-button';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { ROUTES } from '@/config/routes';
import { SITE } from '@/config/site';
import { NAV_LINKS } from '@/content/marketing';

/**
 * A floating pill that stays at the top of the page. It leaves when the camera goes into the machine
 * in the hero: the tour has a bar of its own.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 transition-opacity duration-300 in-[body:has([data-machine-inside])]:pointer-events-none in-[body:has([data-machine-inside])]:opacity-0 in-[body:has([data-machine-inside])]:delay-1000 sm:px-5 sm:pt-4">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 rounded-full border border-border/70 bg-background/90 pr-1.5 pl-5 shadow-soft backdrop-blur-xl">
        <Link
          href={ROUTES.home}
          aria-label={`${SITE.name} home`}
          className="rounded-full py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-0.5">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="rounded-full px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-0.5">
          <ThemeToggle />
          {/* Both are in the page, and one attribute on <html> shows the right one before it paints
              (lib/before-paint.ts). So the page stays the same for everyone and is served as a file. */}
          <LinkButton
            href={ROUTES.login}
            variant="ghost"
            className="hidden sm:inline-flex signed-in:hidden sm:signed-in:hidden"
          >
            Sign in
          </LinkButton>
          <LinkButton href={ROUTES.login} className="signed-in:hidden">
            Start free
          </LinkButton>
          <LinkButton href={ROUTES.dashboard} className="hidden signed-in:inline-flex">
            <span className="max-sm:hidden">Continue to dashboard</span>
            <span className="sm:hidden">Dashboard</span>
            <ArrowRight aria-hidden="true" className="max-sm:hidden" />
          </LinkButton>
        </div>
      </div>
    </header>
  );
}

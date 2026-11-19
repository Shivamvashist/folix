import Link from 'next/link';

import { Logo } from '@/components/brand/logo';
import { LinkButton } from '@/components/shared/link-button';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { ROUTES } from '@/config/routes';
import { SITE } from '@/config/site';
import { NAV_LINKS } from '@/content/marketing';

/** A floating pill that stays at the top of the page. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 rounded-full border border-border/70 bg-background/75 pr-1.5 pl-5 shadow-soft backdrop-blur-xl">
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
                <a
                  href={link.href}
                  className="rounded-full px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-0.5">
          <ThemeToggle />
          <LinkButton href={ROUTES.login} variant="ghost" className="hidden sm:inline-flex">
            Sign in
          </LinkButton>
          <LinkButton href={ROUTES.login}>Start free</LinkButton>
        </div>
      </div>
    </header>
  );
}

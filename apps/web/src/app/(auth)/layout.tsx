import Link from 'next/link';

import { Logo } from '@/components/brand/logo';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { VisitBeacon } from '@/components/shared/visit-beacon';
import { ROUTES } from '@/config/routes';
import { SITE } from '@/config/site';
import { PRINCIPLES, SAMPLE } from '@/content/marketing';

export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="grid flex-1 lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 py-5 sm:px-10">
        <div className="flex items-center justify-between">
          <Link
            href={ROUTES.home}
            aria-label={`${SITE.name} home`}
            className="-mx-2 rounded-md px-2 py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
        <main id="main" className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm">{children}</div>
        </main>
      </div>

      <VisitBeacon area="login" />
      {/* The brand panel: one sample result and the two promises. */}
      <aside className="hidden p-3 lg:block">
        <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[2rem] bg-inverse p-12 text-inverse-foreground">
          <div
            aria-hidden="true"
            className="max-w-sm rotate-[-2deg] rounded-2xl bg-brand p-6 text-brand-foreground"
          >
            <p className="font-mono text-[0.65rem] tracking-[0.14em] uppercase opacity-70">
              {SAMPLE.project.label}
            </p>
            <p className="mt-2 font-display text-2xl leading-tight font-semibold tracking-tight">
              {SAMPLE.project.title}
            </p>
            <p className="mt-3 text-sm leading-relaxed">{SAMPLE.project.sections[2].text}</p>
            <p className="mt-4 font-hand text-xl leading-none">{SAMPLE.exampleLabel}</p>
          </div>

          <ul className="space-y-8">
            {PRINCIPLES.items.map((principle) => (
              <li key={principle.title}>
                <p className="font-display text-3xl font-semibold tracking-tight">{principle.title}</p>
                <p className="mt-3 max-w-md leading-relaxed text-inverse-muted">{principle.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

import { Container } from '@/components/layout/container';
import { Note } from '@/components/shared/marks';
import { type ROUTES } from '@/config/routes';
import type { LegalDocument } from '@/content/legal';
import { env } from '@/env';

type LegalPageProps = {
  document: LegalDocument;
  /** The other legal page, linked at the end. */
  other: { href: typeof ROUTES.privacy | typeof ROUTES.terms; label: string };
};

const DATE_FORMAT = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * A legal page set like an annotated manuscript: the full text, with each section said again in
 * one handwritten line in the margin. Readers in a hurry can read only the margin.
 */
export function LegalPage({ document, other }: LegalPageProps) {
  const contactEmail = env.CONTACT_EMAIL;

  return (
    <Container className="py-14 sm:py-20">
      <header className="max-w-3xl">
        <p className="eyebrow">
          Updated{' '}
          <time dateTime={document.updated}>
            {DATE_FORMAT.format(new Date(`${document.updated}T00:00:00Z`))}
          </time>
        </p>
        <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight sm:text-6xl">
          {document.title}
        </h1>
        <p className="mt-5 max-w-xl text-lead text-muted-foreground">{document.lead}</p>
        {contactEmail ? null : (
          <p className="mt-6 rounded-2xl border border-dashed border-input px-5 py-4 text-sm">
            This is a draft. It is not in force until our contact details are added.
          </p>
        )}
      </header>

      <div className="mt-14 grid gap-x-14 gap-y-12 lg:grid-cols-[13rem_1fr]">
        <nav aria-label="On this page" className="hidden lg:block">
          <ol className="sticky top-28 space-y-1 border-l border-border">
            {[...document.sections, { id: 'contact', title: 'Contact' }].map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="-ml-px block border-l border-transparent py-1.5 pl-4 text-sm text-muted-foreground transition-colors outline-none hover:border-foreground hover:text-foreground focus-visible:border-foreground focus-visible:text-foreground"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0">
          {document.sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className="grid scroll-mt-28 gap-x-10 gap-y-3 border-t border-border py-10 first:border-t-0 first:pt-0 md:grid-cols-[1fr_12rem]"
            >
              <div className="md:order-2">
                <Note className="text-2xl leading-tight">{section.short}</Note>
              </div>
              <div className="max-w-prose md:order-1">
                <h2
                  id={`${section.id}-title`}
                  className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
                >
                  {section.title}
                </h2>
                <div className="mt-4 space-y-4 leading-relaxed text-foreground/85">
                  {section.body.map((block, index) =>
                    typeof block === 'string' ? (
                      <p key={index}>{block}</p>
                    ) : (
                      <ul key={index} className="list-disc space-y-2 pl-5 marker:text-muted-foreground">
                        {block.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    ),
                  )}
                </div>
              </div>
            </section>
          ))}

          <section
            id="contact"
            aria-labelledby="contact-title"
            className="scroll-mt-28 rounded-3xl bg-muted p-7 sm:p-9"
          >
            <h2 id="contact-title" className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              Contact
            </h2>
            <p className="mt-3 max-w-prose leading-relaxed text-foreground/85">
              {contactEmail ? (
                <>
                  Questions about this page or your details? Write to{' '}
                  <a
                    href={`mailto:${contactEmail}`}
                    className="font-medium break-all underline underline-offset-4"
                  >
                    {contactEmail}
                  </a>
                  . We read every message.
                </>
              ) : (
                'Our contact address will be here before Folix opens.'
              )}
            </p>
            <Link
              href={other.href}
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {other.label}
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </section>
        </div>
      </div>
    </Container>
  );
}

/** A draft stays out of search engines. */
export function getLegalRobots() {
  return env.CONTACT_EMAIL ? undefined : { index: false, follow: true };
}

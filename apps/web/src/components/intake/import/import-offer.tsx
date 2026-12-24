import { ArrowRight, Briefcase, type LucideIcon, NotebookText, Sparkles } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';

import { plural } from '@/components/intake/import/describe-entry';
import type { ImportSource } from '@/server/intake/import-data';
import { cn } from '@/lib/utils';

type ImportOfferProps = { source: ImportSource; href: Route };

/** The filled parts of a portfolio, in words. Empty ones are not mentioned. */
function listParts({ counts }: ImportSource): string[] {
  const parts: [number, string][] = [
    [counts.projects, plural(counts.projects, 'project')],
    [counts.experience, plural(counts.experience, 'role')],
    [counts.skills, plural(counts.skills, 'skill')],
    [counts.education, plural(counts.education, 'school')],
    [counts.links, plural(counts.links, 'link')],
  ];
  return parts.filter(([count]) => count > 0).map(([, label]) => label);
}

function toSentence(parts: readonly string[]): string {
  if (parts.length < 2) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
}

/** Three slips of paper in the pocket: how each one rests, and how it rises when the row is pointed at. */
const SLIPS: readonly { icon: LucideIcon; className: string }[] = [
  {
    icon: NotebookText,
    className:
      'left-2 top-2 -rotate-6 group-hover:-translate-y-3 group-hover:-rotate-12 group-focus-visible:-translate-y-3',
  },
  {
    icon: Briefcase,
    className:
      'left-8 top-0.5 rotate-2 delay-50 group-hover:-translate-y-4 group-focus-visible:-translate-y-4',
  },
  {
    icon: Sparkles,
    className:
      'left-14 top-2 rotate-6 delay-100 group-hover:-translate-y-3 group-hover:rotate-12 group-focus-visible:-translate-y-3',
  },
];

/**
 * The quiet fourth way to start: the details from a portfolio the person already has. Slips
 * of paper peek out of a pocket, and rise when the row is pointed at.
 */
export function ImportOffer({ source, href }: ImportOfferProps) {
  const parts = listParts(source);
  const who = [source.name, source.role].filter(Boolean).join(', ') || 'your last portfolio';

  return (
    <Link
      href={href}
      className="group flex items-center gap-6 rounded-3xl border border-border bg-card p-5 transition-[transform,box-shadow] duration-300 outline-none hover:-translate-y-1 hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/50 max-sm:gap-4 sm:px-7"
    >
      <span aria-hidden="true" className="relative h-20 w-26 shrink-0 max-sm:hidden">
        {SLIPS.map(({ icon: Icon, className }) => (
          <span
            key={className}
            className={cn(
              'absolute flex h-14 w-10 justify-center rounded-md border border-border bg-background pt-2 text-muted-foreground shadow-soft transition-transform duration-500 ease-out-expo',
              className,
            )}
          >
            <Icon className="size-4" />
          </span>
        ))}
        <span className="absolute inset-x-0 bottom-0 h-11 rounded-t-sm rounded-b-xl bg-brand">
          <span className="absolute inset-x-1.5 top-1.5 border-t border-dashed border-brand-foreground/40" />
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="eyebrow block">Already told us?</span>
        <span className="mt-1.5 block font-display text-xl font-semibold tracking-tight">
          Import data from your portfolio
        </span>
        <span className="mt-1 block leading-relaxed wrap-anywhere text-muted-foreground">
          <span className="font-medium text-foreground">{who}</span>
          {parts.length > 0 ? `: ${toSentence(parts)}` : ''}. Check it, change it, pick a new look.
        </span>
      </span>
      <ArrowRight
        aria-hidden="true"
        className="size-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
      />
    </Link>
  );
}

import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type PageHeaderProps = {
  /** The small mono label above the title: where the user is. */
  eyebrow: string;
  /** The page's one `h1`. Pass a node to highlight a word with `Highlight`. */
  title: ReactNode;
  description?: string;
  /** Buttons that act on the page, shown beside the title on wide screens. */
  actions?: ReactNode;
  className?: string;
};

/** The top of every screen inside the app: eyebrow, large display title, lead, actions. */
export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
  return (
    <header className={cn('flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 font-display text-5xl font-semibold tracking-tight sm:text-6xl">{title}</h1>
        {description ? <p className="mt-5 max-w-xl text-lead text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

type SectionHeaderProps = {
  /** The id the section's `aria-labelledby` points to. */
  id: string;
  title: string;
  description?: string;
  /** A short mono figure on the right, such as a count. */
  meta?: string;
};

/** The heading of a section inside an app page. */
export function SectionHeader({ id, title, description, meta }: SectionHeaderProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <h2 id={id} className="font-display text-2xl font-semibold tracking-tight">
          {title}
        </h2>
        {meta ? (
          <p className="font-mono text-xs tracking-wide text-muted-foreground uppercase">{meta}</p>
        ) : null}
      </div>
      {description ? <p className="mt-2 text-muted-foreground">{description}</p> : null}
    </div>
  );
}

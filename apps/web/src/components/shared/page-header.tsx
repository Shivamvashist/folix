import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type PageHeaderProps = {
  /** The page's one `h1`. Pass a node to highlight a word with `Highlight`. */
  title: ReactNode;
  description?: string;
  /** Buttons that act on the page, shown beside the title on wide screens. */
  actions?: ReactNode;
  className?: string;
};

/**
 * The top of every screen inside the app: title, one line about it, actions. Smaller than a heading on
 * the landing page, because people come here to do something. The top bar says where they are.
 */
export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <header className={cn('flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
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
        <h2 id={id} className="font-display text-xl font-semibold tracking-tight">
          {title}
        </h2>
        {meta ? (
          <p className="font-mono text-xs tracking-wide text-muted-foreground uppercase">{meta}</p>
        ) : null}
      </div>
      {description ? <p className="mt-1.5 text-muted-foreground">{description}</p> : null}
    </div>
  );
}

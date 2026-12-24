import type { ReactNode } from 'react';

type ReviewGroupProps = {
  title: string;
  /** A line under the title, when the group needs explaining. */
  description?: string;
  action?: ReactNode;
  children: ReactNode;
};

/** One titled block of a review screen, where a person checks details before they are used. */
export function ReviewGroup({ title, description, action, children }: ReviewGroupProps) {
  return (
    <section className="space-y-4 rounded-3xl border border-border bg-card p-6 max-sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {description ? <p className="text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
      {children}
    </section>
  );
}

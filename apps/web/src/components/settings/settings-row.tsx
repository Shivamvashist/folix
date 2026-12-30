import type { ReactNode } from 'react';

import { Panel } from '@/components/shared/panel';

type SettingsRowProps = {
  /** The id the section's `aria-labelledby` points to. */
  id: string;
  title: string;
  description: string;
  children: ReactNode;
};

/** One subject on the settings page: what it is on the left, the controls on the right. */
export function SettingsRow({ id, title, description, children }: SettingsRowProps) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-x-10 gap-y-4 py-8 first:pt-0 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[20rem_minmax(0,1fr)]"
    >
      <div className="lg:pt-2">
        <h2 id={id} className="font-display text-xl font-semibold tracking-tight">
          {title}
        </h2>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <Panel className="p-5 sm:p-6">{children}</Panel>
    </section>
  );
}

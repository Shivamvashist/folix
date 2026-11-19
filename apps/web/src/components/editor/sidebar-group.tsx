import type { ReactNode } from 'react';

type SidebarGroupProps = {
  title: string;
  children: ReactNode;
};

/** One titled block of the editor's side panel. */
export function SidebarGroup({ title, children }: SidebarGroupProps) {
  return (
    <section className="rounded-3xl border border-border bg-card p-5">
      <h2 className="eyebrow mb-4">{title}</h2>
      {children}
    </section>
  );
}

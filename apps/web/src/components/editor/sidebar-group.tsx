import type { ReactNode } from 'react';

type SidebarGroupProps = {
  title: string;
  id?: string;
  children: ReactNode;
};

/** One titled block of the editor's side panel. */
export function SidebarGroup({ title, id, children }: SidebarGroupProps) {
  return (
    <section id={id} className="rounded-3xl border border-border bg-card p-5">
      <h2 className="eyebrow mb-4">{title}</h2>
      {children}
    </section>
  );
}

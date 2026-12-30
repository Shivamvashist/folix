import type { SectionId } from '@folix/schema';
import { useEffect, useState } from 'react';

/** The section that crosses the upper part of the window, or null above the first one. */
export function useSection(
  root: { current: HTMLElement | null },
  sections: readonly SectionId[],
  isOff: boolean,
): SectionId | null {
  const [current, setCurrent] = useState<SectionId | null>(null);
  const key = sections.join();
  useEffect(() => {
    if (isOff) return;
    const seen = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) seen.add(entry.target.id);
          else seen.delete(entry.target.id);
        }
        setCurrent((key.split(',') as SectionId[]).filter((id) => seen.has(id)).at(-1) ?? null);
      },
      { rootMargin: '-30% 0px -60% 0px' },
    );
    root.current?.querySelectorAll('section[id]').forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [root, key, isOff]);
  return current;
}

'use client';

import { type RefObject, startTransition, useEffect, useState } from 'react';

import { joinPreviewQueue } from '@/lib/preview-queue';

/** `wait` takes its turn in the queue, `now` does not, `off` shows no page at all. */
export type PreviewStart = 'wait' | 'now' | 'off';

/** It asks for its turn a little before it is seen. */
const NEAR = '15% 0px';
/** Past this it is taken down again, so a long list never holds more than a screen or two of pages. */
const FAR = '110% 0px';

/** Whether the real page in a preview should be there now. */
export function useLiveSlot(frame: RefObject<Element | null>, start: PreviewStart): boolean {
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    const element = frame.current;
    if (!element || start === 'off') return;
    let leave = () => {};
    const near = new IntersectionObserver(
      ([entry]) => {
        leave();
        if (!entry?.isIntersecting) return;
        // In a transition, so a page that takes long to build can be put aside for a scroll or a press.
        const build = () => startTransition(() => setIsLive(true));
        if (start === 'now') build();
        else leave = joinPreviewQueue(element, build);
      },
      { rootMargin: NEAR },
    );
    const far = new IntersectionObserver(
      ([entry]) => {
        if (entry && !entry.isIntersecting) setIsLive(false);
      },
      { rootMargin: FAR },
    );
    near.observe(element);
    far.observe(element);
    return () => {
      leave();
      near.disconnect();
      far.disconnect();
    };
  }, [frame, start]);

  return isLive && start !== 'off';
}

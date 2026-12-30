'use client';

import { type CSSProperties, useEffect, useRef } from 'react';

/** How many words are lit half, where the light ends. */
const EDGE = 9;

/** Text that is lit word by word while the page reads past it, like a decree held up to a torch. */
export function Decree({ text, className }: { text: string; className: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const parts = text.split(/(\s+)/);
  const count = Math.ceil(parts.length / 2);

  useEffect(() => {
    const decree = ref.current;
    if (!decree || decree.closest('[inert]')) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const { top, height } = decree.getBoundingClientRect();
      // It starts low on the screen, and is done before it leaves the middle.
      const share = (window.innerHeight * 0.82 - top) / (height + window.innerHeight * 0.32);
      decree.style.setProperty('--read', (Math.min(1, Math.max(0, share)) * (count + EDGE)).toFixed(2));
    };
    const ask = () => {
      if (frame === 0) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', ask, { passive: true, capture: true });
    window.addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', ask, { capture: true });
      window.removeEventListener('resize', ask);
    };
  }, [count]);

  return (
    <p ref={ref} className={className}>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          part
        ) : (
          <span
            key={index}
            style={{ '--at': index / 2 } as CSSProperties}
            className="opacity-[clamp(0.5,0.5_+_(var(--read,9999)_-_var(--at))_/_18,1)] motion-reduce:opacity-100"
          >
            {part}
          </span>
        ),
      )}
    </p>
  );
}

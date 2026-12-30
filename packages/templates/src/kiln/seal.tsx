'use client';

import { useEffect, useRef, useState } from 'react';

import { toInitials } from './initials';
import { useWorkshop } from './workshop';

/** The maker's mark of a school: its letters, stamped into clay. */
export function Seal({ name }: { name: string }) {
  const { studio } = useWorkshop();
  const ref = useRef<HTMLSpanElement>(null);
  const [picture, setPicture] = useState<string | null>(null);
  const letters = toInitials(name);

  useEffect(() => {
    let isGone = false;
    let address: string | null = null;
    async function print() {
      const element = ref.current;
      if (!element || letters === '') return;
      const font = getComputedStyle(element).fontFamily;
      const [{ printSeal }] = await Promise.all([
        import('./prints'),
        document.fonts.load(`40px ${font}`, letters).catch(() => []),
      ]);
      const made = await printSeal(letters, font, studio);
      if (isGone) {
        if (made) URL.revokeObjectURL(made);
        return;
      }
      address = made;
      setPicture(made);
    }
    void print().catch(() => null);
    return () => {
      isGone = true;
      if (address) URL.revokeObjectURL(address);
    };
  }, [letters, studio]);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      style={picture ? { backgroundImage: `url(${picture})` } : undefined}
      className={`block size-26 shrink-0 rounded-full bg-cover font-kiln shadow-[0_10px_14px_-6px_rgb(0_0_0/0.35)] transition-transform duration-500 ease-[cubic-bezier(0.3,1.6,0.5,1)] group-hover:rotate-12 motion-reduce:transition-none @3xl:size-32 ${picture ? '' : 'bg-(--fired)'}`}
    />
  );
}

'use client';

import { type ReactNode, useState } from 'react';

import { Pip } from './pip';
import { FOCUS } from './style';

/**
 * A thick button that really goes down when pressed, with Pip sitting on it. Pressing it
 * opens the visitor's mail app and makes Pip hop.
 */
export function PushButton({ href, children }: { href: string; children: ReactNode }) {
  const [presses, setPresses] = useState(0);

  return (
    <div className="relative w-fit pt-14">
      <Pip cheer={presses} className="absolute top-2.5 right-7 z-10" />
      <a
        href={href}
        onClick={() => setPresses((count) => count + 1)}
        className={`group/push relative block rounded-[2rem] ${FOCUS}`}
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 translate-y-3 rounded-[2rem] bg-[color-mix(in_oklab,var(--t-accent),oklch(0.3_0.04_60)_36%)] shadow-(--raise)"
        />
        <span className="relative block rounded-[2rem] bg-(--t-accent) px-8 py-6 pr-28 font-alcove text-2xl font-semibold tracking-tight whitespace-nowrap text-(--t-on-accent) shadow-[inset_0_1.5px_0_oklch(1_0_0/0.5)] transition-transform duration-150 ease-out group-hover/push:translate-y-1 group-active/push:translate-y-2.5 motion-reduce:transition-none">
          {children}
        </span>
      </a>
    </div>
  );
}

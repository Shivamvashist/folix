'use client';

import { type ReactNode, useEffect, useRef } from 'react';

/**
 * The title of one screen of a flow. The button that led here went with the screen before it, so
 * the title takes the focus: the keyboard starts at the top and a screen reader says where it is.
 */
export function StepTitle({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const isFocusLost = document.activeElement === null || document.activeElement === document.body;
    if (isFocusLost) ref.current?.focus({ preventScroll: true });
  }, []);

  return (
    <h1
      ref={ref}
      tabIndex={-1}
      className="mt-4 font-display text-4xl font-semibold tracking-tight outline-none sm:text-5xl"
    >
      {children}
    </h1>
  );
}

type StepScreenProps = {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  children: ReactNode;
};

/** One screen of an intake flow: what it is about, then what to do. */
export function StepScreen({ eyebrow, title, description, children }: StepScreenProps) {
  return (
    <section>
      <p className="eyebrow">{eyebrow}</p>
      <StepTitle>{title}</StepTitle>
      {description ? <p className="mt-4 max-w-2xl text-lead text-muted-foreground">{description}</p> : null}
      <div className="mt-10">{children}</div>
    </section>
  );
}

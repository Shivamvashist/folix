'use client';

import type { SectionId } from '@folix/schema';
import { createContext, useContext } from 'react';

import { toToolKey } from '../parts';

/** What the window knows while somebody reads it. */
type Session = {
  /** The tool a visitor is looking for, as a key, or null. */
  tool: string | null;
  setTool: (tool: string | null) => void;
  section: SectionId | null;
};

export const SessionContext = createContext<Session>({ tool: null, setTool: () => undefined, section: null });
export const useSession = () => useContext(SessionContext);

/** One tool, marked wherever the visitor is looking for it. */
export function Tool({ children }: { children: string }) {
  const { tool } = useSession();
  const key = toToolKey(children);
  return (
    <span
      data-tool={key}
      className={`-mx-0.5 cursor-default rounded-[3px] px-0.5 transition-colors duration-100 ${tool === key ? 'bg-(--t-accent) text-(--t-on-accent)' : ''}`}
    >
      {children}
    </span>
  );
}

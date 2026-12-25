'use client';

import { createContext, type ReactNode, useContext, useState } from 'react';

export type Point = { x: number; y: number };

/** What goes on between the character and the things around it, in window coordinates. */
export type Cast = {
  /** Something worth watching is there. Null when it is over. */
  watch: (point: Point | null) => void;
  onWatch: (listener: (point: Point | null) => void) => () => void;
  /** The character was poked, from this place across the window. */
  poke: (x: number) => void;
  onPoke: (listener: (x: number) => void) => () => void;
};

function createSignal<Value>() {
  const listeners = new Set<(value: Value) => void>();
  return {
    send: (value: Value) => listeners.forEach((listener) => listener(value)),
    listen: (listener: (value: Value) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

function createCast(): Cast {
  const watching = createSignal<Point | null>();
  const poking = createSignal<number>();
  return {
    watch: watching.send,
    onWatch: watching.listen,
    poke: poking.send,
    onPoke: poking.listen,
  };
}

const CastContext = createContext<Cast>(createCast());

/** One per page, so two pages side by side in the gallery do not watch each other's toys. */
export function CastProvider({ children }: { children: ReactNode }) {
  const [cast] = useState(createCast);
  return <CastContext value={cast}>{children}</CastContext>;
}

export function useCast(): Cast {
  return useContext(CastContext);
}

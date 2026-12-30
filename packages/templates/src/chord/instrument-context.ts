'use client';

import { createContext, useContext } from 'react';

import type { StringOf, Tune } from './tuning';

export type Instrument = {
  strings: readonly StringOf[];
  tunes: readonly Tune[];
  isStill: boolean;
  /** The id of the tune that sounds now. */
  playing: string | null;
  /** Whether it is one of all of them, played in order. */
  isCareer: boolean;
  /** Plays a tune, or with null everything in the order it happened. Stops it when it plays already. */
  play: (id: string | null) => void;
  /** One string, by a button. */
  pluck: (index: number) => void;
  /** Calls back with the place of every string that is plucked, from 0 to 1. Returns how to stop. */
  listen: (listener: (place: number) => void) => () => void;
};

export const InstrumentContext = createContext<Instrument | null>(null);

export function useInstrument(): Instrument {
  const instrument = useContext(InstrumentContext);
  if (!instrument) throw new Error('This has to be inside an Instrument.');
  return instrument;
}

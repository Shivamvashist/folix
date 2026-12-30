'use client';

import type { Theme } from '@folix/schema';
import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';

import { Clay } from './clay';
import { type Studio, STUDIOS } from './glazes';
import { getKilnStyle, PAGE } from './style';

type Workshop = {
  clay: Clay;
  studio: Studio;
  /** Tells one studio from another, to make the scenes again when the owner picks another accent. */
  studioKey: string;
  isEditing: boolean;
};

const WorkshopContext = createContext<Workshop | null>(null);

/** A ring drawn under a link, and a tile that swings on its nail until it hangs still. */
const MOVES =
  '@keyframes kiln-ring{from{background-size:0 1.5px}to{background-size:100% 1.5px}}@keyframes kiln-swing{0%{rotate:0deg}18%{rotate:13deg}42%{rotate:-9deg}64%{rotate:5deg}82%{rotate:-2deg}100%{rotate:0deg}}';

/** What every scene of the page shares: the colours, and the one lump of clay the visitor can shape. */
export function WorkshopProvider({
  theme,
  isEditing,
  children,
}: {
  theme: Theme;
  isEditing: boolean;
  children: ReactNode;
}) {
  const [clay] = useState(() => new Clay());
  const { accent } = theme;
  const workshop = useMemo(
    () => ({ clay, studio: STUDIOS[accent], studioKey: accent, isEditing }),
    [clay, accent, isEditing],
  );
  return (
    <WorkshopContext value={workshop}>
      <div style={getKilnStyle(theme)} className={PAGE}>
        <style href="kiln" precedence="medium">
          {MOVES}
        </style>
        {children}
      </div>
    </WorkshopContext>
  );
}

export function useWorkshop(): Workshop {
  const workshop = useContext(WorkshopContext);
  if (!workshop) throw new Error('This needs a WorkshopProvider around it');
  return workshop;
}

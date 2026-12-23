import type { ReactNode } from 'react';

/** One card of the deck, built on the server and handed to the client shell. */
export type DeckCardData = {
  /** Also the `#` link to the card. */
  id: string;
  /** "01" */
  number: string;
  /** "Project", "Role" */
  kind: string;
  /** The suit mark for this kind of card. */
  glyph: string;
  /** Short title for the spread view and for screen readers. */
  title: string;
  /** The contact card is printed in the accent colour. */
  tone: 'paper' | 'accent';
  face: ReactNode;
};

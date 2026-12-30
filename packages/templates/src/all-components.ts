import type { TemplateId } from '@folix/schema';
import type { ComponentType } from 'react';

import { AlcoveTemplate } from './alcove/alcove';
import { CameoTemplate } from './cameo/cameo';
import { CanvasTemplate } from './canvas/canvas';
import { ChordTemplate } from './chord/chord';
import { ConsoleTemplate } from './console/console';
import { DeckTemplate } from './deck/deck';
import { FolioTemplate } from './folio/folio';
import { IndexTemplate } from './index-template/index-template';
import { InkTemplate } from './ink/ink';
import { KilnTemplate } from './kiln/kiln';
import { LoupeTemplate } from './loupe/loupe';
import { MantleTemplate } from './mantle/mantle';
import { NovaTemplate } from './nova/nova';
import { PondTemplate } from './pond/pond';
import { ReelTemplate } from './reel/reel';
import { UnfoldTemplate } from './unfold/unfold';
import { WeftTemplate } from './weft/weft';
import type { TemplateProps } from './types';

/**
 * The code of every template at once, for the tests. Never import it from the app: a page would then
 * download all of them (`live-template.tsx` loads one).
 */
export const ALL_COMPONENTS: Record<TemplateId, ComponentType<TemplateProps>> = {
  folio: FolioTemplate,
  console: ConsoleTemplate,
  canvas: CanvasTemplate,
  index: IndexTemplate,
  reel: ReelTemplate,
  deck: DeckTemplate,
  ink: InkTemplate,
  nova: NovaTemplate,
  alcove: AlcoveTemplate,
  pond: PondTemplate,
  loupe: LoupeTemplate,
  weft: WeftTemplate,
  cameo: CameoTemplate,
  unfold: UnfoldTemplate,
  chord: ChordTemplate,
  kiln: KilnTemplate,
  mantle: MantleTemplate,
};

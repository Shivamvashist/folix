'use client';

import type { TemplateId } from '@folix/schema';
import type { TemplateProps } from '@folix/templates';
import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

/**
 * Every template as a download of its own, so a page gets the code of the one it shows and not
 * of all of them. The imports are written out because `next/dynamic` only finds a file whose
 * name it can read here. It has to happen in a client component: Turbopack does not split what a
 * server component imports, not even with a dynamic import.
 */
const TEMPLATES: Record<TemplateId, ComponentType<TemplateProps>> = {
  folio: dynamic(() => import('@folix/templates/folio').then((module) => module.FolioTemplate)),
  console: dynamic(() => import('@folix/templates/console').then((module) => module.ConsoleTemplate)),
  canvas: dynamic(() => import('@folix/templates/canvas').then((module) => module.CanvasTemplate)),
  index: dynamic(() => import('@folix/templates/index').then((module) => module.IndexTemplate)),
  reel: dynamic(() => import('@folix/templates/reel').then((module) => module.ReelTemplate)),
  deck: dynamic(() => import('@folix/templates/deck').then((module) => module.DeckTemplate)),
  ink: dynamic(() => import('@folix/templates/ink').then((module) => module.InkTemplate)),
  nova: dynamic(() => import('@folix/templates/nova').then((module) => module.NovaTemplate)),
  alcove: dynamic(() => import('@folix/templates/alcove').then((module) => module.AlcoveTemplate)),
  pond: dynamic(() => import('@folix/templates/pond').then((module) => module.PondTemplate)),
  loupe: dynamic(() => import('@folix/templates/loupe').then((module) => module.LoupeTemplate)),
  weft: dynamic(() => import('@folix/templates/weft').then((module) => module.WeftTemplate)),
  cameo: dynamic(() => import('@folix/templates/cameo').then((module) => module.CameoTemplate)),
  kiln: dynamic(() => import('@folix/templates/kiln').then((module) => module.KilnTemplate)),
  mantle: dynamic(() => import('@folix/templates/mantle').then((module) => module.MantleTemplate)),
  unfold: dynamic(() => import('@folix/templates/unfold').then((module) => module.UnfoldTemplate)),
  chord: dynamic(() => import('@folix/templates/chord').then((module) => module.ChordTemplate)),
};

/**
 * One template, drawn from content. The one place that knows their code: everything else names them by
 * id. Until its code is there it draws nothing, so what is behind it shows.
 */
export function LiveTemplate({ templateId, ...props }: TemplateProps & { templateId: TemplateId }) {
  const Template = TEMPLATES[templateId];
  return <Template {...props} />;
}

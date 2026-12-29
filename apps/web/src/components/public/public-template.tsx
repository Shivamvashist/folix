'use client';

import type { PublicContent, TemplateId, Theme } from '@folix/schema';
import { STATIC_UI, type TemplateProps } from '@folix/templates';
import dynamic from 'next/dynamic';
import { type ComponentType, useMemo } from 'react';

import { type MessageTarget, useMessageLine } from '@/components/public/use-message-line';

/**
 * Every template as a download of its own, so a visitor gets the code of the one on the page and
 * not of all of them. The imports are written out because `next/dynamic` only finds a file whose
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
};

type PublicTemplateProps = {
  templateId: TemplateId;
  /** Goes to the browser as data, so only what the owner shows: see `toPublicContent`. */
  content: PublicContent;
  theme: Theme;
  /** Null when the owner takes no messages. */
  messagesTo: MessageTarget | null;
};

/** A portfolio as visitors see it. The whole page is in the server's HTML. */
export function PublicTemplate({ templateId, content, theme, messagesTo }: PublicTemplateProps) {
  const Template = TEMPLATES[templateId];
  const messages = useMessageLine(messagesTo);
  const ui = useMemo(() => ({ ...STATIC_UI, messages }), [messages]);
  return <Template content={content} theme={theme} ui={ui} />;
}

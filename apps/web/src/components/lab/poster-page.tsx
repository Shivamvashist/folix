'use client';

import { createDemoContent, type TemplateId } from '@folix/schema';
import { DEMO_UI } from '@folix/templates';
import { useState } from 'react';

import { DEMO_THEME } from '@/components/templates/demo-theme';
import { LiveTemplate } from '@/components/templates/live-template';

/** What a poster shows: the look the gallery opens with. */
export function PosterPage({ templateId }: { templateId: TemplateId }) {
  const [content] = useState(createDemoContent);
  return (
    <>
      {/* The badge of the development server would be in the picture. */}
      <style>{'nextjs-portal { display: none !important }'}</style>
      <LiveTemplate templateId={templateId} content={content} theme={DEMO_THEME} ui={DEMO_UI} />
    </>
  );
}

'use client';

import type { TemplateId } from '@folix/schema';
import { getTemplate } from '@folix/templates';
import { useState } from 'react';

import { PreviewLoading, PreviewSheen } from '@/components/templates/preview-loading';
import { POSTER_VERSIONS } from '@/lib/template-posters';
import { cn } from '@/lib/utils';

type TemplatePosterProps = {
  templateId: TemplateId;
  /** How wide it is drawn, for the browser to pick the smaller or the larger file. */
  sizes: string;
  /** Only the colours and the shape, while the real page with other words in it is on its way. */
  isBlurred?: boolean;
  /** Light passes over it while the real page is on its way. */
  isWaiting?: boolean;
};

/**
 * The top of a template as a picture, for behind a `ScaledPreview`. A picture costs next to nothing, so a
 * gallery of them scrolls smoothly anywhere. Made by `tooling/posters`.
 */
export function TemplatePoster({ templateId, sizes, isBlurred, isWaiting }: TemplatePosterProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const toUrl = (width: number) =>
    `/images/templates/${templateId}-${width}.webp?v=${POSTER_VERSIONS[templateId]}`;

  return (
    <>
      {isLoaded ? null : <PreviewLoading mark={getTemplate(templateId).mark} />}
      {/* eslint-disable-next-line @next/next/no-img-element -- made in the two sizes it is needed in */}
      <img
        // It can be there before React is.
        ref={(image) => {
          if (image?.complete && image.naturalWidth > 0) setIsLoaded(true);
        }}
        onLoad={() => setIsLoaded(true)}
        src={toUrl(640)}
        srcSet={isBlurred ? undefined : `${toUrl(640)} 640w, ${toUrl(1200)} 1200w`}
        sizes={isBlurred ? undefined : sizes}
        width={1200}
        height={900}
        alt=""
        loading="lazy"
        decoding="async"
        className={cn(
          'absolute inset-0 size-full object-cover object-top transition-opacity duration-500',
          isBlurred && 'scale-115 blur-2xl',
          !isLoaded && 'opacity-0',
        )}
      />
      {isWaiting && isLoaded ? <PreviewSheen /> : null}
    </>
  );
}

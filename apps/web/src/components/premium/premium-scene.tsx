'use client';

import type { PremiumFeature, TemplateId } from '@folix/schema';

import { AddressScene } from '@/components/premium/scenes/address-scene';
import { BadgeScene } from '@/components/premium/scenes/badge-scene';
import { PortfoliosScene } from '@/components/premium/scenes/portfolios-scene';
import { StatsScene } from '@/components/premium/scenes/stats-scene';
import { TemplatesScene } from '@/components/premium/scenes/templates-scene';
import { cn } from '@/lib/utils';

type PremiumSceneProps = {
  feature: PremiumFeature;
  /** The template it is about, when it is about one. */
  templateId?: TemplateId;
  /** The address the person has, or a stand-in. */
  slug: string;
  className?: string;
};

/** One premium feature, shown and not told. Decoration: the words beside it say the same. */
export function PremiumScene({ feature, templateId, slug, className }: PremiumSceneProps) {
  return (
    <div
      aria-hidden="true"
      inert
      className={cn('@container relative overflow-hidden bg-pass text-pass-foreground', className)}
    >
      {feature === 'templates' ? <TemplatesScene front={templateId} /> : null}
      {feature === 'address' ? <AddressScene slug={slug} /> : null}
      {feature === 'badge' ? <BadgeScene /> : null}
      {feature === 'portfolios' ? <PortfoliosScene /> : null}
      {feature === 'stats' ? <StatsScene /> : null}
    </div>
  );
}

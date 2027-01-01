import 'server-only';

import { findDomain } from '@folix/db';
import { getAddressEnd } from '@folix/schema';
import { notFound } from 'next/navigation';

import { PortfolioEditor } from '@/components/editor/portfolio-editor';
import { KnownAccess } from '@/components/premium/premium-provider';
import { TemplatesProvider } from '@/components/templates/templates-context';
import { getPortfolioEditorRoute } from '@/config/routes';
import { env } from '@/env';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { CAN_CONNECT_DOMAINS, PAGES_DOMAIN } from '@/server/addresses/hosts';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { parseStoredPortfolio } from '@/server/portfolio/parse-stored';
import {
  findMyPortfolio,
  getMySlugChangesLeft,
  isMyPublishingBlocked,
  suggestFreeSlug,
} from '@/server/portfolio/portfolio-data';
import { getMyAccess } from '@/server/premium/access';
import { listOffTemplateIds, toPublishable, toWorn } from '@/server/templates/template-availability';

type OpenPortfolioProps = {
  params: Promise<{ portfolioId: string }>;
  /** It has just been made, so it is asked for its address first. Not when it has one, or cannot have one. */
  isLaunch?: boolean;
};

/** Reads one of the person's own portfolios and opens it. */
export async function OpenPortfolio({ params, isLaunch = false }: OpenPortfolioProps) {
  const { portfolioId } = await params;
  await requireUser(getPortfolioEditorRoute(portfolioId));
  const portfolio = await findMyPortfolio(portfolioId);
  if (!portfolio) notFound();

  // Older drafts are upgraded here. One that cannot be read at all is a bug: surface it,
  // never edit it blind.
  const stored = parseStoredPortfolio({
    content: portfolio.draftContent,
    templateId: portfolio.templateId,
    theme: portfolio.theme,
  });
  if (!stored) {
    console.error('[editor] draft could not be read', { portfolioId: portfolio.id });
    throw new Error('This portfolio could not be opened.');
  }

  const [slugChangesLeft, isPublishingBlocked, suggestedSlug, off, { isPremium, endsAt }, domain] =
    await Promise.all([
      getMySlugChangesLeft(),
      isMyPublishingBlocked(),
      portfolio.slug ?? suggestFreeSlug(stored.content.basics.name, portfolio.id),
      listOffTemplateIds(),
      getMyAccess(),
      findDomain(db, portfolio.userId, portfolio.id),
    ]);
  const live =
    portfolio.status === 'published' && portfolio.publishedSnapshot
      ? parseStoredPortfolio(portfolio.publishedSnapshot)
      : null;

  // The choices are compared, not what is worn while one of them is off, and also what publishing would make of
  // the draft. All come from the database through the same schema, so their keys are in order.
  const isUpToDate = [stored, toPublishable(stored, off, isPremium)].some(
    (draft) => JSON.stringify(live) === JSON.stringify(draft),
  );
  const addressEnd = getAddressEnd(endsAt ? new Date(endsAt) : null);

  return (
    <KnownAccess access={{ isPremium, endsAt }}>
      <TemplatesProvider off={off}>
        <PortfolioEditor
          fontClassName={TEMPLATE_FONT_CLASS}
          isLaunch={isLaunch && portfolio.status === 'draft' && !isPublishingBlocked}
          portfolio={{
            id: portfolio.id,
            slug: portfolio.slug,
            suggestedSlug,
            isPublished: portfolio.status === 'published',
            offTemplate: off.includes(stored.templateId) ? stored.templateId : null,
            isUpToDate,
            liveTemplateId: live?.templateId ?? null,
            isSearchHidden: portfolio.isSearchHidden,
            hidesBadge: portfolio.hidesBadge,
            acceptsMessages: portfolio.acceptsMessages,
            autoPublishes: portfolio.autoPublishes,
            slugChangesLeft,
            isPublishingBlocked,
            takedown:
              portfolio.status === 'takenDown'
                ? { reason: portfolio.takedownReason, contactEmail: env.CONTACT_EMAIL ?? null }
                : null,
            ownAddress: {
              pagesDomain: PAGES_DOMAIN,
              canConnect: CAN_CONNECT_DOMAINS,
              usesSubdomain: portfolio.usesSubdomain,
              domain,
              worksUntil: addressEnd?.toISOString() ?? null,
              isWorking: addressEnd !== null && addressEnd > new Date(),
            },
            updatedAt: portfolio.updatedAt.toISOString(),
            ...toWorn(stored, off),
          }}
        />
      </TemplatesProvider>
    </KnownAccess>
  );
}

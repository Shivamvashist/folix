import type { PortfolioSummary } from '@folix/db';
import type { TemplateId } from '@folix/schema';

import type { Access } from '@/lib/premium';
import type { Activity } from '@/server/engagement/activity-data';
import type { MessagePage, OwnerMessage } from '@/server/engagement/messages-data';

/**
 * What the tabs of the app show, as the browser keeps it. It is split by how it changes, because that
 * decides when it is asked for again (docs/rules/02-architecture.md, "Data in the browser").
 */

/** A portfolio as the browser gets it: the moments are text. */
export type PortfolioItem = Omit<
  PortfolioSummary,
  'publishedAt' | 'updatedAt' | 'usesSubdomain' | 'ownHostname'
> & {
  /** The address of its own it can be seen at now, when there is one. */
  ownHost: string | null;
  publishedAt: string | null;
  updatedAt: string;
};

/** Changes only when its owner does something. */
export type Overview = {
  firstName: string;
  portfolios: PortfolioItem[];
  offTemplates: TemplateId[];
  access: Access;
};

/** Changes by itself: other people visit and write. */
export type Pulse = {
  activity: Activity;
  unread: number;
  /** The newest few messages. */
  latest: OwnerMessage[];
};

/** Everything at once, sent along with the first page so that every tab is ready before it is opened. */
export type AppData = { overview: Overview; pulse: Pulse; inbox: MessagePage };

export const APP_KEYS = {
  overview: ['overview'],
  pulse: ['pulse'],
  messages: ['messages'],
} as const;

export type AppKey = keyof typeof APP_KEYS;

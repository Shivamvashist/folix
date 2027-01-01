import { z } from 'zod';

import { ADMIN_ACTIONS, AREAS, REPORT_REASONS, SOURCES } from './admin-options';
import { STATS_INTERVALS } from './admin-range';
import { PASS_IDS, PASS_SOURCES, PREMIUM_FEATURES, PREMIUM_PLACES, PREMIUM_STEPS } from './premium';
import { TEMPLATE_IDS } from './theme-options';

/**
 * The contract between Folix and the admin panel. Every answer goes through its schema on the way out,
 * which drops whatever is not named here: a new column can never leave by accident.
 *
 * Changing something that is here breaks the panel. Add, or make a v2.
 */

const count = z.number().int().nonnegative();
/** Millionths of a US dollar. Whole numbers, so that sums are exact. */
const micros = z.number().int().nonnegative();
const instant = z.iso.datetime();
const day = z.iso.date();
const reason = z.enum(REPORT_REASONS);
/** Why, in the admin's own words. Kept in the log, never shown to the person. */
const note = z.string().trim().min(3).max(500);
const cursor = z.string().max(300);

export const adminErrorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
  requestId: z.string(),
});

const compared = z.object({ value: count, previous: count });
const series = z.array(count);
export const adminRangeSchema = z.object({
  from: day,
  to: day,
  interval: z.enum(STATS_INTERVALS),
  timeZone: z.literal('UTC'),
});

export const FOLIX_METRICS = [
  'siteVisits',
  'activeUsers',
  'signUps',
  'accountsDeleted',
  'pagesCreated',
  'pagesPublished',
  'pagesDeleted',
  'pageViews',
  'messages',
  'reports',
] as const;
export type FolixMetric = (typeof FOLIX_METRICS)[number];

export const overviewSchema = z.object({
  range: adminRangeSchema,
  /** As things stand at this moment, whatever the window. */
  now: z.object({
    users: count,
    bannedUsers: count,
    pages: z.object({ draft: count, live: count, unpublished: count, takenDown: count }),
    reportedPages: count,
  }),
  totals: z.record(z.enum(FOLIX_METRICS), compared),
  /** The first day of each step, and one number per step for every metric. */
  buckets: z.array(day),
  series: z.record(z.enum(FOLIX_METRICS), series),
  visitsByArea: z.array(z.object({ area: z.enum(AREAS), visits: count })),
  visitsBySource: z.array(z.object({ source: z.enum(SOURCES), visits: count })),
  /** How the accounts made in the window first signed in. */
  signUpMethods: z.array(z.object({ method: z.string(), users: count })),
  templates: z.array(z.object({ id: z.string(), pages: count, livePages: count })),
  topPages: z.array(z.object({ pageId: z.uuid(), userId: z.string(), slug: z.string(), views: count })),
});

const aiTotals = z.object({
  calls: count,
  failedCalls: count,
  inputTokens: count,
  outputTokens: count,
  costMicros: micros,
});
export const aiOverviewSchema = z.object({
  range: adminRangeSchema,
  totals: aiTotals,
  previous: aiTotals,
  /** Since the first call ever. */
  allTime: aiTotals,
  perCall: z.object({
    inputTokens: count,
    outputTokens: count,
    costMicros: micros,
    /** Half of the calls were quicker than the first, and 95 of 100 quicker than the second. */
    medianMs: count,
    slowMs: count,
  }),
  /** Calls whose model has no price for that time: their cost is missing from every sum. */
  unpricedCalls: count,
  /** Calls that ended without the provider saying what they used, such as one that ran out of time. */
  uncountedCalls: count,
  buckets: z.array(day),
  series: z.object({ calls: series, costMicros: series, inputTokens: series, outputTokens: series }),
  outcomes: z.array(z.object({ outcome: z.string(), calls: count })),
  models: z.array(aiTotals.extend({ model: z.string() })),
  topUsers: z.array(z.object({ userId: z.string(), email: z.string(), calls: count, costMicros: micros })),
  prices: z.array(
    z.object({ model: z.string(), validFrom: instant, inputMicros: micros, outputMicros: micros }),
  ),
});

export const pageQuerySchema = z.strictObject({
  cursor: cursor.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const aiCallsSchema = z.object({
  calls: z.array(
    z.object({
      id: z.uuid(),
      at: instant,
      userId: z.string().nullable(),
      feature: z.string(),
      model: z.string(),
      outcome: z.string(),
      inputTokens: count,
      outputTokens: count,
      durationMs: count,
      /** Null when there is no price for the model at that time. */
      costMicros: micros.nullable(),
    }),
  ),
  nextCursor: cursor.nullable(),
});

export const aiPriceInputSchema = z.strictObject({
  model: z.string().trim().min(1).max(80),
  validFrom: instant,
  /** For a million tokens. */
  inputMicros: micros.max(1_000_000_000),
  outputMicros: micros.max(1_000_000_000),
  note,
});

export const USER_FILTERS = ['all', 'banned', 'takenDown', 'admin'] as const;
export const userQuerySchema = pageQuerySchema.extend({
  search: z.string().trim().max(100).default(''),
  filter: z.enum(USER_FILTERS).default('all'),
});

const userRow = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  image: z.string().nullable(),
  role: z.enum(['user', 'admin']),
  createdAt: instant,
  lastActiveDay: day.nullable(),
  pages: count,
  livePages: count,
  ban: z.object({ at: instant, reason }).nullable(),
});
export const userListSchema = z.object({ users: z.array(userRow), nextCursor: cursor.nullable() });

export const auditEntrySchema = z.object({
  id: z.uuid(),
  at: instant,
  via: z.string(),
  actor: z.string(),
  action: z.enum(ADMIN_ACTIONS),
  target: z.string(),
  userId: z.string().nullable(),
  reason: reason.nullable(),
  note: z.string(),
});
export const auditListSchema = z.object({
  entries: z.array(auditEntrySchema),
  nextCursor: cursor.nullable(),
});

export const userDetailSchema = userRow.extend({
  signInMethods: z.array(z.string()),
  ai: z.object({ calls: count, costMicros: micros }),
  /** Every pass it ever had, the latest first. Premium runs while `endsAt` at the top is ahead. */
  premium: z.object({
    endsAt: instant.nullable(),
    passes: z.array(
      z.object({
        id: z.uuid(),
        pass: z.enum(PASS_IDS),
        source: z.enum(PASS_SOURCES),
        startsAt: instant,
        endsAt: instant,
        endedEarlyAt: instant.nullable(),
      }),
    ),
  }),
  pageList: z.array(
    z.object({
      id: z.uuid(),
      slug: z.string().nullable(),
      name: z.string().nullable(),
      templateId: z.string(),
      status: z.enum(['draft', 'published', 'unpublished', 'takenDown']),
      /** Whether somebody can open it now. A ban takes a published page away too. */
      isVisible: z.boolean(),
      createdAt: instant,
      updatedAt: instant,
      publishedAt: instant.nullable(),
      takedown: z.object({ at: instant.nullable(), reason: reason.nullable() }).nullable(),
      /** Whether `restored` would bring it back online. Not when nothing was public before the takedown. */
      canBeRestored: z.boolean(),
      views: count,
      messages: count,
      openReports: count,
    }),
  ),
  /** The latest things admins did with this account. */
  history: z.array(auditEntrySchema),
});

/** Says what should be, not what to do, so sending it twice is harmless. */
export const userStatusInputSchema = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('banned'), reason, note }),
  z.strictObject({ status: z.literal('active'), note }),
]);

export const pageStatusInputSchema = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('takenDown'), reason, note }),
  /** The takedown was a mistake: the same page is back. */
  z.strictObject({ status: z.literal('restored'), note }),
  /** The owner has fixed it: the old page is dropped, and they may publish again. */
  z.strictObject({ status: z.literal('released'), note }),
]);

export const templateListSchema = z.object({
  templates: z.array(
    z.object({
      id: z.enum(TEMPLATE_IDS),
      name: z.string(),
      isLive: z.boolean(),
      /** The one every page falls back to. It cannot be switched off. */
      isFallback: z.boolean(),
      pages: count,
      livePages: count,
      updatedAt: instant.nullable(),
    }),
  ),
});
export const templateInputSchema = z.strictObject({ isLive: z.boolean(), note });

export const reportListSchema = z.object({
  reports: z.array(
    z.object({
      id: z.uuid(),
      pageId: z.uuid(),
      userId: z.string(),
      reportedSlug: z.string(),
      pageStatus: z.string(),
      reason,
      details: z.string(),
      createdAt: instant,
    }),
  ),
});
export const dismissReportsInputSchema = z.strictObject({
  reportIds: z.array(z.uuid()).min(1).max(100),
  note,
});

/** The same `reference` never counts twice, so a change that is sent again gives one pass. */
export const passInputSchema = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('given'), pass: z.enum(PASS_IDS), reference: z.uuid(), note }),
  /** Ends what is left now. */
  z.strictObject({ status: z.literal('ended'), note }),
]);

/** What people met that is premium, and how far they went. `wanted` are the ones to write to. */
export const premiumInterestSchema = z.object({
  since: instant,
  /** Accounts with a pass that is running. */
  activePasses: count,
  interest: z.array(
    z.object({
      feature: z.enum(PREMIUM_FEATURES).nullable(),
      place: z.enum(PREMIUM_PLACES),
      step: z.enum(PREMIUM_STEPS),
      times: count,
      people: count,
    }),
  ),
  /** Who pressed "get", the latest first. At most 200. */
  wanted: z.array(
    z.object({ userId: z.string(), email: z.string(), pass: z.string().nullable(), at: instant }),
  ),
});
export const premiumQuerySchema = z.strictObject({
  days: z.coerce.number().int().min(1).max(365).default(30),
});

/** `changed` is false when it already was as asked. */
export const changeSchema = z.object({ changed: z.boolean() });

export const manifestSchema = z.object({
  project: z.literal('folix'),
  version: z.literal(1),
  /** What this project can do. The panel shows only these. */
  features: z.array(z.string()),
  /** What the key that asked may do. */
  scope: z.enum(['read', 'full']),
  time: instant,
});

export type Overview = z.input<typeof overviewSchema>;
export type AiOverview = z.input<typeof aiOverviewSchema>;

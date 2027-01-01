/**
 * Every internal path, in one place. Link to `ROUTES.x`, never to a string literal.
 *
 * A new top-level segment here must also be added to RESERVED_SLUGS in @folix/schema,
 * because public portfolios live at `/<slug>` (routes.test.ts enforces this).
 */
export const ROUTES = {
  home: '/',
  /** The public tour: a CV read, a page built, and the page itself. */
  howItWorks: '/how-it-works',
  /** For people who want to be told when Folix opens. */
  waitlist: '/waitlist',
  /** The same tour, which ends at the waitlist. */
  waitlistTour: '/waitlist/how-it-works',
  login: '/login',
  appHome: '/app',
  dashboard: '/app/dashboard',
  messages: '/app/messages',
  newPortfolio: '/app/new',
  quickForm: '/app/new/form',
  cvUpload: '/app/new/cv',
  interview: '/app/new/interview',
  importPortfolio: '/app/new/import',
  settings: '/app/settings',
  templates: '/app/templates',
  /** What a pass opens, and the way to one. */
  premium: '/app/premium',
  /** Reports and takedowns. Only for accounts with the admin role. */
  moderation: '/app/moderation',
  privacy: '/privacy',
  terms: '/terms',
  styleGuide: '/styleguide',
  /** Developer page of micro interactions. Answers 404 in production. */
  lab: '/lab',
  api: {
    views: '/api/views',
    visits: '/api/visits',
    waitlist: '/api/waitlist',
    waitlistCount: '/api/waitlist/count',
    accountExport: '/api/account/export',
    domain: '/api/portfolios/domain',
  },
} as const;

/** The form on the waitlist page. */
export const WAITLIST_FORM_ID = 'join';
export const WAITLIST_FORM_ROUTE = `${ROUTES.waitlist}#${WAITLIST_FORM_ID}` as const;

/** Added to the sign-in address after an account is deleted, so the page can say so. */
export const ACCOUNT_DELETED_PARAM = 'deleted';

/** Sent to the sign-in page instead of signing in: this account is banned, and why. */
export const BANNED_ERROR = 'banned';
export const BAN_REASON_PARAM = 'reason';

export function getBannedRoute(reason: string) {
  return `${ROUTES.login}?error=${BANNED_ERROR}&${BAN_REASON_PARAM}=${reason}` as const;
}

/** Which message is open, in the address of the messages page. */
export const MESSAGE_PARAM = 'm';

/** The messages page with one message open. */
export function getMessageRoute(messageId: string) {
  return `${ROUTES.messages}?${MESSAGE_PARAM}=${messageId}` as const;
}

/** One portfolio, for its owner: to look at, and to edit. */
export function getPortfolioEditorRoute(portfolioId: string) {
  return `/app/portfolios/${portfolioId}` as const;
}

/** What the address of a portfolio ends with when it opens for editing. */
export const EDIT_HASH = '#edit';

/** The same portfolio, already being edited. */
export function getPortfolioEditRoute(portfolioId: string) {
  return `${getPortfolioEditorRoute(portfolioId)}${EDIT_HASH}` as const;
}

/** The same portfolio, asked for its address first: the last step of making one. */
export function getPortfolioLaunchRoute(portfolioId: string) {
  return `/app/portfolios/${portfolioId}/launch` as const;
}

/** Starting a new portfolio from the details in one the person already has. */
export function getImportRoute(portfolioId: string) {
  return `${ROUTES.importPortfolio}/${portfolioId}` as const;
}

/**
 * The owner's draft exactly as visitors will get it. Shown in a frame by the editor, and the
 * only page that allows a frame (next.config.ts).
 */
export function getPortfolioPreviewRoute(portfolioId: string) {
  return `/preview/${portfolioId}` as const;
}

/** The full-size preview of one template, with demo content. */
export function getTemplatePreviewRoute(templateId: string) {
  return `/app/templates/${templateId}` as const;
}

/** The form for reporting a public page. */
export function getReportRoute(slug: string) {
  return `/report/${slug}` as const;
}

/** The public page of a published portfolio. */
export function getPublicPortfolioRoute(slug: string) {
  return `/${slug}` as const;
}

/** Where a page is found by the name it was asked for. Only `proxy.ts` leads here. */
export function getHostPageRoute(host: string) {
  return `/site/${host}` as const;
}

/** Where a signed-in user lands when no return path was requested. */
export const DEFAULT_SIGNED_IN_ROUTE = ROUTES.appHome;

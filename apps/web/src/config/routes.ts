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
  login: '/login',
  appHome: '/app',
  dashboard: '/app/dashboard',
  newPortfolio: '/app/new',
  quickForm: '/app/new/form',
  cvUpload: '/app/new/cv',
  interview: '/app/new/interview',
  importPortfolio: '/app/new/import',
  settings: '/app/settings',
  templates: '/app/templates',
  /** Reports and takedowns. Only for accounts with the admin role. */
  moderation: '/app/moderation',
  privacy: '/privacy',
  terms: '/terms',
  styleGuide: '/styleguide',
  /** Developer page of micro interactions. Answers 404 in production. */
  lab: '/lab',
  api: {
    views: '/api/views',
    accountExport: '/api/account/export',
  },
} as const;

/** Added to the sign-in address after an account is deleted, so the page can say so. */
export const ACCOUNT_DELETED_PARAM = 'deleted';

/** The editor for one portfolio. */
export function getPortfolioEditorRoute(portfolioId: string) {
  return `/app/portfolios/${portfolioId}` as const;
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

/** Where a signed-in user lands when no return path was requested. */
export const DEFAULT_SIGNED_IN_ROUTE = ROUTES.appHome;

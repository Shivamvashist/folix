/**
 * Every internal path, in one place. Link to `ROUTES.x`, never to a string literal.
 *
 * A new top-level segment here must also be added to RESERVED_SLUGS in @folix/schema,
 * because public portfolios live at `/<slug>` (routes.test.ts enforces this).
 */
export const ROUTES = {
  home: '/',
  login: '/login',
  appHome: '/app',
  dashboard: '/app/dashboard',
  newPortfolio: '/app/new',
  quickForm: '/app/new/form',
  cvUpload: '/app/new/cv',
  interview: '/app/new/interview',
  settings: '/app/settings',
  templates: '/app/templates',
  styleGuide: '/styleguide',
  api: {
    auth: '/api/auth',
    health: '/api/health',
    views: '/api/views',
  },
} as const;

/** The editor for one portfolio. */
export function getPortfolioEditorRoute(portfolioId: string) {
  return `/app/portfolios/${portfolioId}` as const;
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

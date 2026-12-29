import { describe, expect, it } from 'vitest';

import { getFramedPageHeaders, getSecurityHeaders } from './security-headers';

const LIVE = { isDevelopment: false, isHttps: true };
const policy = (headers: { key: string; value: string }[]) =>
  headers.find((header) => header.key === 'Content-Security-Policy')?.value ?? '';

describe('the security policy', () => {
  it('allows nothing from another site, and no eval, on the live site', () => {
    expect(policy(getSecurityHeaders(LIVE))).not.toMatch(/https?:|\*|unsafe-eval/);
    expect(policy(getSecurityHeaders({ ...LIVE, isDevelopment: true }))).toContain("'unsafe-eval'");
  });

  it('lets only our own pages frame the preview, and nobody frame the rest', () => {
    expect(policy(getSecurityHeaders(LIVE))).toContain("frame-ancestors 'none'");
    expect(policy(getFramedPageHeaders(LIVE))).toContain("frame-ancestors 'self'");
  });

  it('does not force https on a site that has none', () => {
    expect(policy(getSecurityHeaders(LIVE))).toContain('upgrade-insecure-requests');
    expect(policy(getSecurityHeaders({ ...LIVE, isHttps: false }))).not.toContain('upgrade-insecure');
  });
});

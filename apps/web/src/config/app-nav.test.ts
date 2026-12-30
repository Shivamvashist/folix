import { describe, expect, it } from 'vitest';

import { APP_NAV, getCrumbs, isNavItemActive } from './app-nav';

const activeAt = (pathname: string) =>
  APP_NAV.filter((item) => isNavItemActive(item, pathname)).map((item) => item.id);

describe('the menu of the app', () => {
  it('marks exactly one item on every page that has one', () => {
    expect(activeAt('/app')).toEqual(['portfolios']);
    expect(activeAt('/app/new/cv')).toEqual(['portfolios']);
    expect(activeAt('/app/portfolios/abc')).toEqual(['portfolios']);
    expect(activeAt('/app/messages')).toEqual(['messages']);
    expect(activeAt('/app/templates/folio')).toEqual(['templates']);
  });

  it('marks nothing on settings, which is in the account menu', () => {
    expect(activeAt('/app/settings')).toEqual([]);
  });

  it('does not take a longer word for the same page', () => {
    expect(activeAt('/app/newsletter')).toEqual([]);
  });
});

describe('getCrumbs', () => {
  const labels = (pathname: string) => getCrumbs(pathname).map((crumb) => crumb.label);

  it('says where a page is', () => {
    expect(labels('/app')).toEqual(['Portfolios']);
    expect(labels('/app/new')).toEqual(['Portfolios', 'New portfolio']);
    expect(labels('/app/new/cv')).toEqual(['Portfolios', 'New portfolio', 'From a CV']);
    expect(labels('/app/templates/folio')).toEqual(['Templates', 'Preview']);
    expect(labels('/app/settings')).toEqual(['Settings']);
  });

  it('links everything but the page itself', () => {
    expect(getCrumbs('/app/new/cv').map((crumb) => Boolean(crumb.href))).toEqual([true, true, false]);
  });
});

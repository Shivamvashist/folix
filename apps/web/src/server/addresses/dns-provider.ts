import 'server-only';

import type { DomainState } from '@/lib/domain-state';

type Provider = NonNullable<DomainState['provider']>;

const CLOUDFLARE_HINT = 'Switch the orange cloud off next to each line, so that it says “DNS only”.';

/** Companies by the end of their name servers. The link goes to where the lines are added. */
const PROVIDERS: readonly { end: string; provider: Provider }[] = [
  {
    end: 'domaincontrol.com',
    provider: { name: 'GoDaddy', url: 'https://dcc.godaddy.com/control/portfolio', hint: null },
  },
  {
    end: 'cloudflare.com',
    provider: { name: 'Cloudflare', url: 'https://dash.cloudflare.com', hint: CLOUDFLARE_HINT },
  },
  {
    end: 'registrar-servers.com',
    provider: { name: 'Namecheap', url: 'https://ap.www.namecheap.com/domains/list', hint: null },
  },
  {
    end: 'dns-parking.com',
    provider: { name: 'Hostinger', url: 'https://hpanel.hostinger.com/domains', hint: null },
  },
  {
    end: 'hostinger.com',
    provider: { name: 'Hostinger', url: 'https://hpanel.hostinger.com/domains', hint: null },
  },
  {
    end: 'googledomains.com',
    provider: { name: 'Squarespace', url: 'https://account.squarespace.com/domains', hint: null },
  },
  {
    end: 'squarespacedns.com',
    provider: { name: 'Squarespace', url: 'https://account.squarespace.com/domains', hint: null },
  },
  {
    end: 'porkbun.com',
    provider: { name: 'Porkbun', url: 'https://porkbun.com/account/domainsSpeedy', hint: null },
  },
  { end: 'name.com', provider: { name: 'Name.com', url: 'https://www.name.com/account/domain', hint: null } },
  {
    end: 'vercel-dns.com',
    provider: { name: 'Vercel', url: 'https://vercel.com/dashboard/domains', hint: null },
  },
  { end: 'bigrock.in', provider: { name: 'BigRock', url: null, hint: null } },
  { end: 'ui-dns.com', provider: { name: 'IONOS', url: null, hint: null } },
  { end: 'gandi.net', provider: { name: 'Gandi', url: null, hint: null } },
  { end: 'ovh.net', provider: { name: 'OVH', url: null, hint: null } },
];

/** Who looks after the settings of a domain, from its name servers. */
export function findProvider(nameServers: readonly string[]): Provider | null {
  const found = PROVIDERS.find(({ end }) =>
    nameServers.some((server) => server === end || server.endsWith(`.${end}`)),
  );
  return found?.provider ?? null;
}

import 'server-only';

import { createHmac } from 'node:crypto';

import { findDomain, noteDomainChecked, setDomainLive } from '@folix/db';

import { env } from '@/env';
import { type DomainLine, type DomainState, hasEveryLine } from '@/lib/domain-state';
import { lookUp } from '@/server/addresses/dns';
import { findProvider } from '@/server/addresses/dns-provider';
import { type DomainName, splitName } from '@/server/addresses/read-name';
import {
  type DomainConfig,
  holdDomain,
  type ProjectDomain,
  readDomainConfig,
  verifyDomain,
} from '@/server/addresses/vercel-domains';
import { db } from '@/server/db';
import { expireHost, expirePublicPages } from '@/server/portfolio/public-cache';
import { getAccess } from '@/server/premium/access';

const PROOF_LABEL = '_folix';

/** The text that proves a domain is this account's: nobody else can work it out, or use it for theirs. */
function getProof(userId: string, hostname: string): string {
  const code = createHmac('sha256', `${env.BETTER_AUTH_SECRET}:folix-domain`).update(`${userId}:${hostname}`);
  return `folix-${code.digest('hex').slice(0, 24)}`;
}

/** A name as the settings of the domain want it: without what was bought, and `@` for that alone. */
const toShort = (...labels: string[]): string => labels.filter(Boolean).join('.') || '@';

type Look = { expected: string; seen: readonly string[]; isFine?: boolean };

function compare({ expected, seen, isFine = false }: Look): Pick<DomainLine, 'state' | 'found'> {
  if (isFine || seen.includes(expected)) return { state: 'found', found: null };
  const [other] = seen;
  return other === undefined ? { state: 'missing', found: null } : { state: 'different', found: other };
}

/** The lines this domain needs, and how each of them stands now. */
async function readLines(userId: string, name: DomainName, config: DomainConfig): Promise<DomainLine[]> {
  const { hostname, before } = name;
  const isWhole = before === '';
  const [proofs, addresses, aliases, wwwAliases] = await Promise.all([
    lookUp('TXT', `${PROOF_LABEL}.${hostname}`),
    lookUp('A', hostname),
    isWhole ? [] : lookUp('CNAME', hostname),
    isWhole ? lookUp('CNAME', `www.${hostname}`) : [],
  ]);
  const proof = getProof(userId, hostname);
  const lines: DomainLine[] = [
    {
      id: 'page',
      ...(isWhole
        ? { type: 'A', name: '@', value: config.ipv4 }
        : { type: 'CNAME', name: toShort(before), value: config.cname }),
      ...compare({
        expected: isWhole ? config.ipv4 : config.cname,
        seen: isWhole || aliases.length === 0 ? addresses : aliases,
        // The host knows more ways to point here than the one we ask for.
        isFine: config.isPointingHere,
      }),
    },
    {
      id: 'proof',
      type: 'TXT',
      name: toShort(PROOF_LABEL, before),
      value: proof,
      ...compare({ expected: proof, seen: proofs }),
    },
  ];
  if (isWhole) {
    lines.push({
      id: 'www',
      type: 'CNAME',
      name: 'www',
      value: config.cname,
      // Any of the host's own names does.
      ...compare({
        expected: config.cname,
        seen: wwwAliases,
        isFine: wwwAliases.some((alias) => /\.vercel-dns(?:-\d+)?\.com$/.test(alias)),
      }),
    });
  }
  return lines;
}

/** The extra line for a domain that somebody uses with the same host already, in another project. */
function toReleaseLine(held: ProjectDomain, name: DomainName): DomainLine | null {
  const wanted = held.verification.find((line) => line.type === 'TXT');
  if (!wanted) return null;
  const short = wanted.domain.endsWith(`.${name.bought}`)
    ? wanted.domain.slice(0, -name.bought.length - 1)
    : wanted.domain;
  return { id: 'release', type: 'TXT', name: short, value: wanted.value, state: 'missing', found: null };
}

type Owner = { userId: string; portfolioId: string };

/**
 * Looks at a domain and puts the page on it as soon as everything is in place. Nothing is asked of the host
 * before the proof is there, so nobody can fill our project with domains that are not theirs, or take one that
 * still points here from its last owner. Null when the portfolio has no domain.
 */
export async function checkDomain({ userId, portfolioId }: Owner): Promise<DomainState | null> {
  const domain = await findDomain(db, userId, portfolioId);
  const name = domain && splitName(domain.hostname);
  if (!name) return null;
  const { hostname } = name;

  const [config, nameServers, { isPremium }] = await Promise.all([
    readDomainConfig(hostname),
    lookUp('NS', name.bought),
    getAccess(userId),
  ]);
  const lines = await readLines(userId, name, config);
  const isProven = lines.some((line) => line.id === 'proof' && line.state === 'found');
  const state: DomainState = {
    hostname,
    status: domain.status,
    lines,
    provider: findProvider(nameServers),
    problem: null,
  };

  if (domain.status === 'live' || !isProven || !isPremium) {
    await noteDomainChecked(db, portfolioId);
    return state;
  }

  const held = await holdDomain(hostname);
  if (held && !held.verified && !(await verifyDomain(hostname))) {
    const release = toReleaseLine(held, name);
    if (release) lines.push(release);
  }
  if (hasEveryLine(lines)) {
    // Asked again: the host may only know the domain since a moment ago.
    const isPointingHere = config.isPointingHere || (await readDomainConfig(hostname)).isPointingHere;
    if (!held) state.problem = 'refused';
    else if (!isPointingHere) state.problem = 'conflict';
  }
  if (state.problem || !hasEveryLine(lines)) {
    await noteDomainChecked(db, portfolioId);
    return state;
  }

  // "www" leads to the page too. Without it the page still works, so a refusal is only logged.
  if (name.before === '') await holdDomain(`www.${hostname}`, hostname);
  const live = await setDomainLive(db, portfolioId, hostname);
  // Changed or removed while we looked.
  if (!live) return checkDomain({ userId, portfolioId });
  for (const lostId of live.lost) expirePublicPages(lostId, []);
  expirePublicPages(portfolioId, [live.slug]);
  expireHost(hostname);
  return { ...state, status: 'live' };
}

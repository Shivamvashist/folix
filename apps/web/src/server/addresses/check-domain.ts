import 'server-only';

import { findDomain, markDomainHeld, noteDomainChecked, type OwnDomain, setDomainLive } from '@folix/db';

import { type DomainState, hasEveryLine } from '@/lib/domain-state';
import { lookUp } from '@/server/addresses/dns';
import { findProvider } from '@/server/addresses/dns-provider';
import { readLines, toReleaseLine } from '@/server/addresses/domain-lines';
import { type DomainName, splitName } from '@/server/addresses/read-name';
import { releaseDomain } from '@/server/addresses/release-domain';
import { holdDomain, readDomainConfig, verifyDomain } from '@/server/addresses/vercel-domains';
import { db } from '@/server/db';
import { expireHost, expirePublicPages } from '@/server/portfolio/public-cache';
import { getAccess } from '@/server/premium/access';

type Owner = { userId: string; portfolioId: string };

/** A domain that nothing is known about yet. */
export const toUnseen = ({ hostname, status }: Pick<OwnDomain, 'hostname' | 'status'>): DomainState => ({
  hostname,
  status,
  isBroken: false,
  lines: [],
  provider: null,
  problem: null,
});

/**
 * Whether a live domain still leads here. When it has not for some days, the page goes by its other addresses,
 * so that search engines are not sent to a dead one, and the first good look brings it back.
 */
async function checkLive(owner: Owner, domain: OwnDomain, name: DomainName): Promise<DomainState | null> {
  const { hostname } = domain;
  const config = await readDomainConfig(hostname);
  const isBroken = !config.isPointingHere;
  const now = await noteDomainChecked(db, owner.portfolioId, hostname, isBroken);
  // Changed or removed while we looked.
  if (!now) return null;
  if (now.isResting !== domain.isResting) expirePublicPages(owner.portfolioId, []);
  const state: DomainState = { ...toUnseen(domain), isBroken };
  if (!isBroken) return state;

  const [line] = (await readLines(owner.userId, name, config)).filter(({ id }) => id === 'page');
  if (line) state.lines = [line];
  // The line is there, so another one for the same name is in its way.
  if (line?.state === 'found') state.problem = 'conflict';
  return state;
}

/**
 * Looks at a domain and puts the page on it as soon as everything is in place. Nobody is asked to answer for it
 * before the proof is there, so nobody can fill our project with domains that are not theirs, or take one that
 * still points here from its last owner. Null when the portfolio has no domain. Throws when the service that
 * hosts us cannot say: that is no reason to tell somebody that their settings are wrong.
 */
export async function checkDomain(owner: Owner): Promise<DomainState | null> {
  const { userId, portfolioId } = owner;
  const domain = await findDomain(db, userId, portfolioId);
  const name = domain && splitName(domain.hostname);
  if (!name) return null;
  if (domain.status === 'live') return checkLive(owner, domain, name);
  // Nothing comes of looking without a pass.
  if (!(await getAccess(userId)).isPremium) return toUnseen(domain);
  const { hostname } = name;

  const [config, nameServers] = await Promise.all([readDomainConfig(hostname), lookUp('NS', name.bought)]);
  const lines = await readLines(userId, name, config);
  const state: DomainState = { ...toUnseen(domain), lines, provider: findProvider(nameServers) };
  const isProven = lines.some((line) => line.id === 'proof' && line.state === 'found');
  if (!isProven) {
    await noteDomainChecked(db, portfolioId, hostname);
    return state;
  }

  // Written down first: what we ask for now has to be let go of one day, whatever happens in between.
  if (!(await markDomainHeld(db, portfolioId, hostname))) return checkDomain(owner);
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
    if (await noteDomainChecked(db, portfolioId, hostname)) return state;
    return startOver(owner, hostname);
  }

  // "www" leads to the page too. Without it the page still works, so a refusal is only logged.
  if (name.before === '') await holdDomain(`www.${hostname}`, hostname);
  const live = await setDomainLive(db, portfolioId, hostname);
  if (!live) return startOver(owner, hostname);
  for (const lostId of live.lost) expirePublicPages(lostId, []);
  expirePublicPages(portfolioId, [live.slug]);
  expireHost(hostname);
  return { ...state, status: 'live' };
}

/** The domain was changed or removed while we had it added: it is let go of, and the new one looked at. */
async function startOver(owner: Owner, hostname: string): Promise<DomainState | null> {
  await releaseDomain(hostname);
  return checkDomain(owner);
}

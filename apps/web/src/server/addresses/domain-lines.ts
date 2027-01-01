import 'server-only';

import { createHmac } from 'node:crypto';

import { env } from '@/env';
import type { DomainLine } from '@/lib/domain-state';
import { lookUp } from '@/server/addresses/dns';
import type { DomainName } from '@/server/addresses/read-name';
import type { DomainConfig, ProjectDomain } from '@/server/addresses/vercel-domains';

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

/** The lines a domain needs, and how each of them stands now. */
export async function readLines(
  userId: string,
  name: DomainName,
  config: DomainConfig,
): Promise<DomainLine[]> {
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
export function toReleaseLine(held: ProjectDomain, name: DomainName): DomainLine | null {
  const wanted = held.verification.find((line) => line.type === 'TXT');
  if (!wanted) return null;
  const short = wanted.domain.endsWith(`.${name.bought}`)
    ? wanted.domain.slice(0, -name.bought.length - 1)
    : wanted.domain;
  return { id: 'release', type: 'TXT', name: short, value: wanted.value, state: 'missing', found: null };
}

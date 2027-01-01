import 'server-only';

import { z } from 'zod';

import { env } from '@/env';

/**
 * The few things we ask of the service that hosts us: that it answers for a domain and makes its certificate,
 * and that it stops doing so. https://vercel.com/docs/rest-api/projects
 */
const API = 'https://api.vercel.com';
const TIMEOUT_MS = 8_000;

const projectDomainSchema = z.object({
  verified: z.boolean(),
  verification: z
    .array(z.object({ type: z.string(), domain: z.string(), value: z.string() }))
    .optional()
    .default([]),
});
export type ProjectDomain = z.infer<typeof projectDomainSchema>;

/** Several answers, the one with the lowest rank being the best. */
function getBest<T>(answers: readonly { rank: number; value: T }[]): T | undefined {
  return [...answers].sort((a, b) => a.rank - b.rank)[0]?.value;
}

const configSchema = z.object({
  misconfigured: z.boolean(),
  recommendedCNAME: z.array(z.object({ rank: z.number(), value: z.string() })).default([]),
  recommendedIPv4: z.array(z.object({ rank: z.number(), value: z.array(z.string()) })).default([]),
});
export type DomainConfig = { isPointingHere: boolean; cname: string; ipv4: string };

/** What has always worked, for when the service has nothing better to say. */
const USUAL = { cname: 'cname.vercel-dns-0.com', ipv4: '76.76.21.21' };

type Answer = { status: number; body: unknown };

/** One call. Throws when the service cannot be reached: the caller says "try again". */
async function call(method: 'GET' | 'POST' | 'DELETE', path: string, body?: object): Promise<Answer> {
  const url = new URL(path, API);
  if (env.VERCEL_TEAM_ID) url.searchParams.set('teamId', env.VERCEL_TEAM_ID);
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${env.VERCEL_DOMAINS_TOKEN}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  });
  return { status: response.status, body: await response.json().catch(() => null) };
}

const project = () => encodeURIComponent(env.VERCEL_PROJECT_ID ?? '');

/**
 * Where a domain has to point, and whether it does. Throws when the service gives no clear answer, such as
 * when our key has run out: taken for "it does not", people would repair settings that are right.
 */
export async function readDomainConfig(hostname: string): Promise<DomainConfig> {
  const { status, body } = await call('GET', `/v6/domains/${encodeURIComponent(hostname)}/config`);
  const config = configSchema.safeParse(body);
  if (status >= 300 || !config.success)
    throw new Error(`The host could not say where a domain leads (${status}).`);
  const { misconfigured, recommendedCNAME, recommendedIPv4 } = config.data;
  return {
    isPointingHere: !misconfigured,
    cname: getBest(recommendedCNAME)?.replace(/\.$/, '') ?? USUAL.cname,
    ipv4: getBest(recommendedIPv4)?.[0] ?? USUAL.ipv4,
  };
}

/** Makes sure our project answers for a name. Null when the service refuses, with the reason in the log. */
export async function holdDomain(name: string, redirect?: string): Promise<ProjectDomain | null> {
  const asked = { name, ...(redirect ? { redirect, redirectStatusCode: 308 } : {}) };
  const added = await call('POST', `/v10/projects/${project()}/domains`, asked);
  // Ours already, from an earlier try, or somebody else's until they prove it: asking says which.
  const answer =
    added.status < 300
      ? added
      : await call('GET', `/v9/projects/${project()}/domains/${encodeURIComponent(name)}`);
  const domain = projectDomainSchema.safeParse(answer.body);
  if (answer.status < 300 && domain.success) return domain.data;
  console.error('[domains] the host refused a domain', { status: added.status, answer: added.body });
  return null;
}

/** Asks the service to look again whether a domain it knew from elsewhere has been released to us. */
export async function verifyDomain(name: string): Promise<boolean> {
  const answer = await call('POST', `/v9/projects/${project()}/domains/${encodeURIComponent(name)}/verify`);
  const domain = projectDomainSchema.safeParse(answer.body);
  return answer.status < 300 && domain.success && domain.data.verified;
}

/** Stops answering for a name. Not being there is what was asked for. */
export async function dropDomain(name: string): Promise<void> {
  const { status, body } = await call(
    'DELETE',
    `/v9/projects/${project()}/domains/${encodeURIComponent(name)}`,
  );
  if (status >= 300 && status !== 404) {
    console.error('[domains] a domain could not be removed', { status, body });
  }
}

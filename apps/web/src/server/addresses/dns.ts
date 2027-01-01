import 'server-only';

import { z } from 'zod';

const RESOLVER = 'https://cloudflare-dns.com/dns-query';
const TIMEOUT_MS = 4_000;

/** The numbers the network uses for these kinds of lines. */
const TYPE_NUMBER = { A: 1, NS: 2, CNAME: 5, TXT: 16 } as const;
type DnsType = keyof typeof TYPE_NUMBER;

const answerSchema = z.object({
  Answer: z.array(z.object({ type: z.number(), data: z.string() })).default([]),
});

/** `"abc" "def"` is one text in two pieces. Names end with a dot. */
function toValue(type: DnsType, data: string): string {
  if (type !== 'TXT') return data.toLowerCase().replace(/\.$/, '');
  const pieces = [...data.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((piece) => piece[1]);
  return pieces.length > 0 ? pieces.join('') : data;
}

/**
 * What the settings of a domain say now, asked over https, so it works wherever this runs and is not an old
 * answer of the server's own network. Empty when there is nothing, or nobody answered: both mean "not yet".
 */
export async function lookUp(type: DnsType, name: string): Promise<string[]> {
  try {
    const response = await fetch(`${RESOLVER}?name=${encodeURIComponent(name)}&type=${type}`, {
      headers: { Accept: 'application/dns-json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: 'no-store',
    });
    if (!response.ok) return [];
    const { Answer } = answerSchema.parse(await response.json());
    return Answer.filter((line) => line.type === TYPE_NUMBER[type]).map((line) => toValue(type, line.data));
  } catch (error) {
    console.warn('[domains] a lookup failed', { type, error });
    return [];
  }
}

/** A person's own domain, as they type it and as it is kept. No Zod in this file. */

/** The longest name the network allows. */
const HOSTNAME_MAX_LENGTH = 253;
/** Room for somebody who pastes a whole link. */
export const DOMAIN_INPUT_MAX_LENGTH = 500;

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/**
 * The name in what somebody typed or pasted, in the form the network uses: `https://www.Shivam.com/about` is
 * `shivam.com`, and letters outside a to z become punycode. "www." is left out, because the two belong
 * together and both are set up. Null when there is no domain in it.
 */
export function toHostname(input: string): string | null {
  const typed = input.trim();
  if (typed === '' || typed.length > DOMAIN_INPUT_MAX_LENGTH || /[\s@]/.test(typed)) return null;
  const address = /^https?:\/\//i.test(typed) ? typed : `https://${typed}`;
  if (!URL.canParse(address)) return null;
  const url = new URL(address);
  if (url.port !== '') return null;
  const hostname = url.hostname.replace(/\.$/, '').replace(/^www\.(?=.+\.)/, '');
  const labels = hostname.split('.');
  const isName = labels.length >= 2 && labels.every((label) => LABEL.test(label));
  // The last part of a name is never a number. Of a network address it is.
  const hasEnding = /^(?:[a-z]{2,}|xn--[a-z0-9-]+)$/.test(labels.at(-1) ?? '');
  return isName && hasEnding && hostname.length <= HOSTNAME_MAX_LENGTH ? hostname : null;
}

/** Whether a name is this one or lies under it. */
export function isWithin(hostname: string, parent: string): boolean {
  return hostname === parent || hostname.endsWith(`.${parent}`);
}

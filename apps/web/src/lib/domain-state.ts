/** What the browser is told about somebody's own domain. Worked out on the server at every check. */

/** One line to add where the domain was bought. */
export type DomainLine = {
  /** `proof` says whose it is, `page` and `www` lead here, `release` frees it from another project. */
  id: 'proof' | 'page' | 'www' | 'release';
  type: 'A' | 'CNAME' | 'TXT';
  /** As those settings want it: without the domain itself, and `@` for the domain alone. */
  name: string;
  value: string;
  state: 'found' | 'missing' | 'different';
  /** What stands there now, when it is something else. */
  found: string | null;
};

export type DomainState = {
  hostname: string;
  status: 'pending' | 'live';
  /** It is live, and its settings have been changed since, so it does not lead here any more. */
  isBroken: boolean;
  /** Empty while there is nothing to add or to repair. */
  lines: DomainLine[];
  /** Where its settings are, when we recognise the company. */
  provider: { name: string; url: string | null; hint: string | null } | null;
  /**
   * All lines are there, and it does not work yet. `conflict`: something else for the same name gets in the way.
   * `refused`: the service that hosts us said no, which only we can sort out.
   */
  problem: 'conflict' | 'refused' | null;
};

/** Everything needed has been found. "www" is nice to have and holds nothing up. */
export const hasEveryLine = (lines: readonly DomainLine[]): boolean =>
  lines.every((line) => line.id === 'www' || line.state === 'found');

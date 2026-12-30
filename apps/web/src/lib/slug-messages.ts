import { getSlugIssue, SLUG_MAX_LENGTH, SLUG_MIN_LENGTH, type SlugIssue } from '@folix/schema';

/** What to tell the user for each way an address can be wrong. Each says how to fix it. */
export const SLUG_ISSUE_MESSAGES: Record<SlugIssue, string> = {
  tooShort: `Use at least ${SLUG_MIN_LENGTH} characters.`,
  tooLong: `Use ${SLUG_MAX_LENGTH} characters or fewer.`,
  invalidCharacters: 'Use lowercase letters, numbers and single hyphens only.',
  reserved: 'That address is reserved. Try another.',
};

/** A starting suggestion for an address, made from a name: "Shivam V" becomes "shivam-v". */
export function suggestSlug(name: string): string {
  return (
    name
      .normalize('NFKD')
      // An accent is a mark of its own now. Dropped, or "José" would become "jose-".
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, SLUG_MAX_LENGTH)
      .replace(/-+$/g, '')
  );
}

/** Other addresses to try when that one is taken. Whether they are free is only known once one is picked. */
export function suggestOtherSlugs(slug: string): string[] {
  return [`hey-${slug}`, `${slug}-works`, `${slug}-folio`].filter((idea) => getSlugIssue(idea) === null);
}

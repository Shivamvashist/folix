import { tidy } from '@folix/schema';

/** How the lines of a CV give away what they are. Shared by the rules that read them. */

export const YEAR_RANGE_PATTERN =
  /((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(19|20)\d{2}\s*(?:-|–|\u2014|to|until)\s*((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?((19|20)\d{2}|present|now|current|today)/i;
export const ROLE_WORDS =
  /\b(engineer|engineering|developer|designer|manager|analyst|scientist|architect|consultant|lead|intern|student|researcher|writer|marketer|founder|director|specialist|administrator|devops|programmer|accountant|teacher|nurse|officer|assistant|associate|coordinator|executive|representative|freelancer|trainee|apprentice|editor|producer|strategist|technician|tester|recruiter|owner|partner|president|head|cto|ceo)\b/i;
export const BULLET = /^[•\-*▪◦●]/;
/** Words in a row without a capital: a sentence, not a company and its city. PDFs often lose bullets. */
export const READS_AS_SENTENCE = /(?:\s\p{Ll}+){2}/u;

export function stripBullet(line: string): string {
  return tidy(line).replace(/^[•\-*▪◦●]\s*/, '');
}

/** "SHIVAM SHARMA" as a name in a sentence. A name in mixed letters is left as it is. */
export function toNameCase(name: string): string {
  if (name !== name.toUpperCase()) return name;
  return name.replace(/\p{L}+/gu, (word) => word.charAt(0) + word.slice(1).toLowerCase());
}

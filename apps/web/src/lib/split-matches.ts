export type TextPart = { text: string; isMatch: boolean };

/** How much of a long text is shown before the first match. */
const LEAD = 24;

/**
 * Cuts a text into what matches a search and what does not, in any case. A match far into the text
 * is brought to the front, so it shows in a list that has room for one line.
 */
export function splitMatches(text: string, search: string, { isShort = false } = {}): TextPart[] {
  const wanted = search.trim().toLowerCase();
  if (wanted === '') return [{ text, isMatch: false }];
  const parts: TextPart[] = [];
  const lower = text.toLowerCase();
  // A few letters change length in lower case. Then the places would be wrong: show it plain.
  if (lower.length !== text.length) return [{ text, isMatch: false }];

  let from = 0;
  let at = lower.indexOf(wanted);
  if (isShort && at > LEAD) {
    from = at - LEAD;
    parts.push({ text: '...', isMatch: false });
  }
  while (at !== -1) {
    if (at > from) parts.push({ text: text.slice(from, at), isMatch: false });
    from = at + wanted.length;
    parts.push({ text: text.slice(at, from), isMatch: true });
    at = lower.indexOf(wanted, from);
  }
  if (from < text.length) parts.push({ text: text.slice(from), isMatch: false });
  return parts;
}

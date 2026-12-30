/** The first letters of a name, for a stamp: "University of Delhi" is UD. */
export function toInitials(name: string): string {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const big = words.filter((word) => /^[\p{Lu}\p{N}]/u.test(word));
  return (big.length > 0 ? big : words)
    .slice(0, 3)
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();
}

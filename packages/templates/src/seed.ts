/** A number for an id, 0 to 99.7. Always the same for the same item, wherever it stands in its list. */
export function toSeed(id: string): number {
  let seed = 7;
  for (const letter of id) seed = (seed * 31 + (letter.codePointAt(0) ?? 0)) % 997;
  return seed / 10;
}

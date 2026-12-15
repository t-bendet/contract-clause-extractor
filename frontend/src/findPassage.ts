/** Return the unique quote's original offsets (end exclusive), or null. */
export function findPassage(source: string, quote: string) {
  if (!quote.trim()) return null;
  const pattern = quote.trim().split(/\s+/)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("\\s+");
  const search = new RegExp(pattern, "g");
  const match = search.exec(source);
  if (!match) return null;
  // Include overlapping occurrences when checking for ambiguity.
  search.lastIndex = match.index + 1;
  if (search.test(source)) return null;
  return { start: match.index, end: match.index + match[0].length };
}

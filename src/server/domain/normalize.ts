/** Canonical form for free-text keys (locations, price items): trimmed, lowercase, single spaces. */
export function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Grouping key for the fair-price index. */
export function priceItemKey(itemName: string, location: string): string {
  return `${normalize(itemName)}|${normalize(location)}`;
}

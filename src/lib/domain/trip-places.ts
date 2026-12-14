/** Same as the API's `normalize()`: trimmed, lowercase, single spaces. */
function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Places to search for a trip: its destination first, then the town of each stop (the last part
 * of "Spot, Town"), once each, in the order they appear. Routes ("Sylhet to Jaflong") are skipped.
 */
export function tripPlaces(destination: string, locations: string[]): string[] {
  const seen = new Set<string>();
  const places: string[] = [];
  const towns = locations.filter((l) => !/\sto\s/i.test(l)).map((l) => l.split(",").at(-1) ?? "");
  for (const raw of [destination, ...towns]) {
    const place = raw.trim().replace(/\s+/g, " ");
    const key = normalize(place);
    if (key.length < 2 || seen.has(key)) continue;
    seen.add(key);
    places.push(place);
  }
  return places;
}

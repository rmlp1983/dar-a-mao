/**
 * Municipality search that forgives accents, missing words and small typos
 * ("vila nova gaia" → Vila Nova de Gaia, "lisbo" → Lisboa, "matozinhos" → Matosinhos).
 * Pure and small: it ships to the browser.
 */

/** The municipality fields the search needs. */
export interface Place {
  code: string;
  name: string;
  distrito: string;
}

/** Small words ignored when matching ("de", "da"…), so "vila nova gaia" still matches. */
const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o']);

/** Lowercase, without accents or punctuation: "São João" → "sao joao". */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** The words of a text that matter for matching (normalized, without small words). */
export function tokens(text: string): string[] {
  return normalize(text)
    .split(' ')
    .filter((t) => t && !STOP.has(t));
}

/** Levenshtein distance with an early exit above `max`. */
export function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  // Previous row of the edit-distance table.
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(
        prev[j]! + 1,
        cur[j - 1]! + 1,
        prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      cur.push(v);
      best = Math.min(best, v);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length]!;
}

/** Typos tolerated by word length: none under 4 letters, 1 up to 6, then 2. */
const allowed = (len: number) => (len >= 7 ? 2 : len >= 4 ? 1 : 0);

/** Score of one query token against one name token: 0 exact, 1 prefix, 2+ fuzzy, Infinity none. */
export function tokenScore(q: string, n: string): number {
  if (q === n) return 0;
  if (n.startsWith(q)) return 1;
  const max = allowed(q.length);
  if (!max) return Infinity;
  // Compare against the name token, and against its prefix of the same length (typing in progress).
  const d = Math.min(distance(q, n, max), distance(q, n.slice(0, q.length), max));
  return d <= max ? 2 + d : Infinity;
}

/** A municipality and how well it matched (lower is better). */
export interface Match<T> {
  place: T;
  score: number;
}

/** The municipalities that best match what the person typed, best first. */
export function searchPlaces<T extends Place>(query: string, places: readonly T[], limit = 8): T[] {
  const q = tokens(query);
  if (!q.length) return [];
  const results: Match<T>[] = [];
  for (const place of places) {
    const n = tokens(place.name);
    // Sum of the best score of each typed word against the name's words.
    let total = 0;
    for (const qt of q) {
      let best = Infinity;
      for (const nt of n) best = Math.min(best, tokenScore(qt, nt));
      total += best;
      if (total === Infinity) break;
    }
    if (total === Infinity) continue;
    // Prefer names that start with the query and shorter names (fewer unmatched words).
    const startsWith = normalize(place.name).startsWith(normalize(query)) ? -1 : 0;
    results.push({ place, score: total + startsWith + (n.length - q.length) * 0.1 });
  }
  return results
    .sort((a, b) => a.score - b.score || a.place.name.localeCompare(b.place.name, 'pt'))
    .slice(0, limit)
    .map((m) => m.place);
}

/** Nearest municipality centroid (haversine). Coordinates are used once and never stored. */
export function nearestPlace<T extends { centroid: { lat: number; lon: number } }>(
  lat: number,
  lon: number,
  places: readonly T[],
): T | undefined {
  // Degrees to radians.
  const rad = Math.PI / 180;
  let best: T | undefined;
  let bestD = Infinity;
  for (const p of places) {
    const { lat: plat, lon: plon } = p.centroid;
    const dLat = (plat - lat) * rad;
    const dLon = (plon - lon) * rad;
    // Haversine term: grows with the distance, so the smallest is the nearest.
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat * rad) * Math.cos(plat * rad) * Math.sin(dLon / 2) ** 2;
    if (h < bestD) {
      bestD = h;
      best = p;
    }
  }
  return best;
}

/**
 * F3 — which resources answer a need in a place, and in what order. Runs at build time
 * to pre-render the results pages; the browser only merges and filters what is already there.
 *
 * Order (secção F3): (1) emergency and 24 h lines that are relevant, (2) local to the
 * municipality, (3) district or regional, (4) national. Guides to benefits come in phase 4.
 */
import type { Resource } from './data/schema';
import type { TimeZone } from './opening-hours';

export type Group = 'now' | 'local' | 'regional' | 'national';
export const GROUP_ORDER: Group[] = ['now', 'local', 'regional', 'national'];

export interface GeoPlace {
  code: string;
  distrito: string;
  /** NUTS III; null in the source for some islands, then the region is used. */
  nuts3: string | null;
  region?: string;
  timezone: string;
}

export interface Selection {
  /** Category id from the taxonomy, or "outra" for anything. */
  category: string;
  /** DTMN code, or undefined when the person prefers not to say. */
  concelho?: string | undefined;
}

export interface Ranked {
  resource: Resource;
  group: Group;
}

const LOCAL_SCOPES = new Set(['concelhio', 'freguesia']);

/**
 * Where a resource sits for a place, or null when it does not serve it.
 * Shared with the browser (src/scripts/quiz.ts), so both always agree.
 */
export function groupOf(
  r: { scope: string; codes: readonly string[] },
  place: GeoPlace | undefined,
  byCode: ReadonlyMap<string, GeoPlace>,
): Exclude<Group, 'now'> | null {
  if (r.scope === 'nacional') return 'national';
  if (!place) return null;
  if (LOCAL_SCOPES.has(r.scope)) return r.codes.includes(place.code) ? 'local' : null;
  // District or regional resources: match on the district (distrital) or NUTS III (regional).
  const places = r.codes.map((c) => byCode.get(c)).filter((p): p is GeoPlace => !!p);
  const area = (p: GeoPlace) =>
    r.scope === 'distrital' ? p.distrito : (p.nuts3 ?? p.region ?? p.distrito);
  return places.some((p) => area(p) === area(place)) ? 'regional' : null;
}

export interface Sortable {
  group: Group;
  emergency: boolean;
  name: string;
}

export const compareRanked = (a: Sortable, b: Sortable) =>
  GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) ||
  Number(b.emergency) - Number(a.emergency) ||
  a.name.localeCompare(b.name, 'pt');

export function selectResults(
  resources: readonly Resource[],
  geo: readonly GeoPlace[],
  sel: Selection,
): Ranked[] {
  const byCode = new Map(geo.map((g) => [g.code, g]));
  const place = sel.concelho ? byCode.get(sel.concelho) : undefined;
  const relevant = (r: Resource) => sel.category === 'outra' || r.categories.includes(sel.category);

  const ranked: Ranked[] = [];
  for (const r of resources) {
    if (!relevant(r)) continue;
    const g = groupOf(
      { scope: r.scope, codes: (r.locations ?? []).map((l) => l.concelho) },
      place,
      byCode,
    );
    if (!g) continue;
    ranked.push({ resource: r, group: r.emergency || r.available24h ? 'now' : g });
  }
  const key = (x: Ranked): Sortable => ({
    group: x.group,
    emergency: x.resource.emergency,
    name: x.resource.name,
  });
  return ranked.sort((a, b) => compareRanked(key(a), key(b)));
}

/** True when nothing local or regional answers the need (empty state, secção F3). */
export function hasNoLocal(ranked: readonly Ranked[]): boolean {
  return !ranked.some(
    (r) =>
      r.group === 'local' ||
      r.group === 'regional' ||
      (r.group === 'now' && r.resource.scope !== 'nacional'),
  );
}

/** Time zone of a resource: the one of its first municipality, otherwise mainland Portugal. */
export function timeZoneOf(r: Resource, geo: readonly GeoPlace[]): TimeZone {
  const code = r.locations?.[0]?.concelho;
  const tz = code ? geo.find((g) => g.code === code)?.timezone : undefined;
  return (tz as TimeZone | undefined) ?? 'Europe/Lisbon';
}

/** Facts the browser needs to filter and highlight cards without re-reading the data. */
export function cardFacts(r: Resource) {
  const phone = r.channels.some((c) => c.type === 'phone');
  const appointment = r.channels.some(
    (c) => c.type === 'presencial' && c.requiresAppointment === true,
  );
  return {
    phone,
    noAppointment: !appointment,
    audiences: r.audiences ?? [],
  };
}

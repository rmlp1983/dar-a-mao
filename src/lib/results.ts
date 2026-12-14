/**
 * F3 — which resources answer a need in a place, and in what order. Runs at build time
 * to pre-render the results pages; the browser only merges and filters what is already there.
 *
 * Order (secção F3): (1) emergency and 24 h lines that are relevant, (2) local to the
 * municipality, (3) district or regional, (4) national. Guides to benefits come in phase 4.
 */
import type { Resource } from './data/schema';
import type { TimeZone } from './opening-hours';

/** Result sections: lines for right now, local, district/regional and national. */
export type Group = 'now' | 'local' | 'regional' | 'national';
/** The order the sections are shown in. */
export const GROUP_ORDER: Group[] = ['now', 'local', 'regional', 'national'];

/** The municipality fields the ranking needs. */
export interface GeoPlace {
  code: string;
  distrito: string;
  /** NUTS III; null in the source for some islands, then the region is used. */
  nuts3: string | null;
  region?: string;
  timezone: string;
}

/** What the person chose in the questionnaire. */
export interface Selection {
  /** Category id from the taxonomy, or "outra" for anything. */
  category: string;
  /** DTMN code, or undefined when the person prefers not to say. */
  concelho?: string | undefined;
}

/** A resource and the section it goes in. */
export interface Ranked {
  resource: Resource;
  group: Group;
}

/** Scopes that serve named municipalities only. */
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
  // The area that must match: the district for "distrital", otherwise NUTS III or the region.
  const area = (p: GeoPlace) =>
    r.scope === 'distrital' ? p.distrito : (p.nuts3 ?? p.region ?? p.distrito);
  return places.some((p) => area(p) === area(place)) ? 'regional' : null;
}

/** The fields used to sort results. */
export interface Sortable {
  group: Group;
  emergency: boolean;
  name: string;
}

/** Sorts results: by section, then emergency lines first, then by name. */
export const compareRanked = (a: Sortable, b: Sortable) =>
  GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) ||
  Number(b.emergency) - Number(a.emergency) ||
  a.name.localeCompare(b.name, 'pt');

/** The resources that answer a selection, in the order they are shown. */
export function selectResults(
  resources: readonly Resource[],
  geo: readonly GeoPlace[],
  sel: Selection,
): Ranked[] {
  const byCode = new Map(geo.map((g) => [g.code, g]));
  const place = sel.concelho ? byCode.get(sel.concelho) : undefined;
  // "outra" (something else) matches every need.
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
    // Emergency and 24-hour lines go to the top section, whatever their scope.
    ranked.push({ resource: r, group: r.emergency || r.available24h ? 'now' : g });
  }
  // The sort fields of a result.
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

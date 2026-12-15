/**
 * A compact, lossless format for the local result cards (ADR 003). The cards are still drawn
 * once, at build time, by ResourceCard.astro; this only removes what repeats between them.
 *
 * Cards with the same structure share one template. A value that is the same in all of them stays
 * in the template; one that can be worked out from another (the name inside a link label, the
 * address inside the map link) becomes a reference; only the rest is stored, column by column.
 */

/** How a value is derived from another one: as it is, digits only, or encoded for a URL. */
type Transform = 0 | 1 | 2;
/** A piece of a template: fixed text, or [column, transform]. */
type Part = string | [column: number, transform: Transform];
/** One stored column: a value per card, or the distinct values and an index per card. */
type Column = string[] | { v: string[]; i: number[] | number };
/** Cards that share a template: positions in the original order, pieces and columns. */
export interface PackedGroup {
  n: number[];
  p: Part[];
  c: Column[];
}
/** The whole file: the number of cards and the groups. */
export interface PackedCards {
  size: number;
  groups: PackedGroup[];
}
/** What the questionnaire needs to choose a card before building its HTML. */
export interface CardMeta {
  scope: string;
  cats: string[];
  /** Municipality codes. */
  codes: string[];
}

/** The HTML entities the build writes in text and attributes. */
const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&#38;': '&',
  '&quot;': '"',
  '&#34;': '"',
  '&#39;': "'",
  '&lt;': '<',
  '&gt;': '>',
};
const unescapeHtml = (s: string) => s.replace(/&(?:amp|quot|lt|gt|#3[489]);/g, (e) => ENTITIES[e]!);

/** Applies a transform to a stored value. */
const transform = (value: string, t: Transform): string =>
  t === 0 ? value : t === 1 ? value.replace(/\D/g, '') : encodeURIComponent(unescapeHtml(value));

/** The value of a stored column for the card at `row`. */
function valueAt(group: PackedGroup, column: number, row: number): string {
  const c = group.c[column]!;
  if (Array.isArray(c)) return c[row]!;
  // A number points to another column whose indexes are the same.
  const indexes = typeof c.i === 'number' ? (group.c[c.i] as { i: number[] }).i : c.i;
  return c.v[indexes[row]!]!;
}

/** The HTML of one card of a group. */
export function unpackCard(group: PackedGroup, row: number): string {
  return group.p
    .map((part) =>
      typeof part === 'string' ? part : transform(valueAt(group, part[0], row), part[1]),
    )
    .join('');
}

/** The HTML of the cards that `keep` accepts, in their original order. */
export function unpackCards(
  packed: PackedCards,
  keep: (meta: CardMeta) => boolean = () => true,
): string[] {
  const out: string[] = new Array<string>(packed.size);
  for (const group of packed.groups) {
    group.n.forEach((position, row) => {
      // Columns 0 to 2 are always the scope, the needs and the municipalities.
      const [scope, cats, locs] = [0, 1, 2].map((c) => valueAt(group, c, row));
      const meta = {
        scope: scope!,
        cats: cats!.split(' '),
        codes: locs!.split(' ').filter(Boolean),
      };
      if (keep(meta)) out[position] = unpackCard(group, row);
    });
  }
  return out.filter((html) => html !== undefined);
}

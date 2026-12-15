/** The build-time half of card-pack.ts: packs the cards and proves that nothing was lost. */
import { unpackCards, type PackedCards, type PackedGroup } from './card-pack';

/** Splits a card into fixed markup (even positions) and values (odd): attributes and text. */
function split(html: string): string[] {
  const out: string[] = [];
  let fixed = '';
  for (const [token] of html.matchAll(/<[^>]*>|[^<]+/g)) {
    if (!token.startsWith('<')) {
      out.push(fixed, token);
      fixed = '';
      continue;
    }
    let last = 0;
    for (const m of token.matchAll(/="([^"]*)"/g)) {
      out.push(fixed + token.slice(last, m.index + 2), m[1]!);
      fixed = '';
      last = m.index + 2 + m[1]!.length;
    }
    fixed += token.slice(last);
  }
  out.push(fixed);
  return out;
}

/** The value of a data attribute in the card's first tag ('' when it has none). */
const dataOf = (html: string, name: string): string =>
  html.slice(0, html.indexOf('>')).match(new RegExp(` data-${name}="([^"]*)"`))?.[1] ?? '';

const TRANSFORMS = [
  (v: string) => v,
  (v: string) => v.replace(/\D/g, ''),
  (v: string) =>
    encodeURIComponent(
      v
        .replace(/&(?:#34|quot);/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&(?:amp|#38);/g, '&'),
    ),
] as const;

/** Packs rendered cards. Throws if unpacking does not give back exactly the same HTML. */
export function packCards(cards: string[]): PackedCards {
  // Same fixed markup: same group.
  const shapes = new Map<string, number[]>();
  const pieces = cards.map(split);
  pieces.forEach((p, i) => {
    const key = p.filter((_, j) => j % 2 === 0).join('\0');
    const group = shapes.get(key);
    if (group) group.push(i);
    else shapes.set(key, [i]);
  });

  const groups = [...shapes.values()].map((n): PackedGroup => {
    const first = pieces[n[0]!]!;
    const parts: PackedGroup['p'] = [];
    const push = (part: PackedGroup['p'][number]) => {
      if (part === '') return;
      if (typeof part === 'string' && typeof parts.at(-1) === 'string')
        parts[parts.length - 1] += part;
      else parts.push(part);
    };
    // The stored columns, starting with what the questionnaire filters on.
    const stored = ['scope', 'cats', 'locs'].map((name) => n.map((i) => dataOf(cards[i]!, name)));

    first.forEach((piece, j) => {
      if (j % 2 === 0) return push(piece);
      const values = n.map((i) => pieces[i]![j]!);
      if (values.every((v) => v === piece)) return push(piece);
      // Worked out from a stored column, with the same text before and after?
      for (let c = 0; c < stored.length; c++) {
        for (const t of [0, 1, 2] as const) {
          const column = stored[c]!.map(TRANSFORMS[t]);
          if (column.some((v) => v.length < 2)) continue;
          const at = piece.indexOf(column[0]!);
          if (at < 0) continue;
          const [before, after] = [piece.slice(0, at), piece.slice(at + column[0]!.length)];
          if (!values.every((v, row) => v === before + column[row] + after)) continue;
          push(before);
          push([c, t]);
          push(after);
          return;
        }
      }
      stored.push(values);
      push([stored.length - 1, 0]);
    });

    // Columns with few distinct values keep each one once.
    const c: PackedGroup['c'] = [];
    const seen = new Map<string, number>();
    stored.forEach((values, index) => {
      const distinct = [...new Set(values)];
      if (distinct.length > values.length / 2 && values.length > 1) return void c.push(values);
      const indexes = values.map((v) => distinct.indexOf(v));
      const key = indexes.join();
      const same = seen.get(key);
      if (same === undefined) seen.set(key, index);
      c.push({ v: distinct, i: same ?? indexes });
    });
    return { n, p: parts, c };
  });

  const packed = { size: cards.length, groups };
  const back = unpackCards(packed);
  const wrong = cards.findIndex((html, i) => html !== back[i]);
  if (wrong >= 0 || back.length !== cards.length)
    throw new Error(`card-pack: card ${wrong} changed when packed`);
  return packed;
}

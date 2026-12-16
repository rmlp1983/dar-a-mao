/** The build-time half of card-pack.ts: packs the cards and proves that nothing was lost. */
import { unpackCards, type PackedCards, type PackedGroup, type Text } from './card-pack';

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

/** How many characters all the values have in common at the start and at the end. */
function common(values: string[]): [start: number, end: number] {
  const first = values[0]!;
  const shortest = Math.min(...values.map((v) => v.length));
  let start = 0;
  while (start < shortest && values.every((v) => v[start] === first[start])) start++;
  let end = 0;
  while (end < shortest - start && values.every((v) => v.at(-1 - end) === first.at(-1 - end)))
    end++;
  return [start, end];
}

/** Cuts markup before each element, so that cards of different shapes have pieces in common. */
const elements = (markup: string): string[] => markup.split(/(?=<(?:li|ul|p|a|span|h\d)\b)/);

/** Moves the texts that appear more than once to one list, and leaves their position behind. */
function shareTexts(groups: PackedGroup[]): string[] {
  for (const g of groups)
    g.p = g.p.flatMap((x): PackedGroup['p'] => (typeof x === 'string' ? elements(x) : [x]));
  /** Replaces every text of the groups with what `fn` returns. */
  const each = (fn: (text: string) => Text) => {
    const run = (x: Text) => (typeof x === 'string' ? fn(x) : x);
    for (const g of groups) {
      g.p = g.p.map((x) => (Array.isArray(x) ? x : run(x)));
      g.c = g.c.map((x) => (Array.isArray(x) ? x.map(run) : { v: x.v.map(run), i: x.i }));
    }
  };
  const count = new Map<string, number>();
  each((text) => {
    count.set(text, (count.get(text) ?? 0) + 1);
    return text;
  });
  // A very short text takes less space than its position.
  const texts = [...count].filter(([text, n]) => n > 1 && text.length > 4).map(([text]) => text);
  const position = new Map(texts.map((text, i) => [text, i]));
  each((text) => position.get(text) ?? text);
  return texts;
}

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
      // Store only what changes ("mailto:" stays in the template), so other values can reuse it.
      const [start, end] = common(values);
      stored.push(values.map((v) => v.slice(start, v.length - end)));
      push(piece.slice(0, start));
      push([stored.length - 1, 0]);
      push(piece.slice(piece.length - end));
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
    return { n: n.map((at, row) => at - (n[row - 1] ?? 0)), p: parts, c };
  });

  const packed = { size: cards.length, texts: shareTexts(groups), groups };
  const back = unpackCards(packed);
  const wrong = cards.findIndex((html, i) => html !== back[i]);
  if (wrong >= 0 || back.length !== cards.length)
    throw new Error(`card-pack: card ${wrong} changed when packed`);
  return packed;
}

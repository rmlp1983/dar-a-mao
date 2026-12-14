/**
 * F5 — Site search on the device. The browser downloads the same index for everyone
 * (/d/pesquisa.json) and searches it locally: what people type never leaves the device and
 * never goes into the URL (principle 3). Forgives accents and small typos, and finds a page
 * through the taxonomy synonyms ("fome" → Comida, "renda" → Casa e alojamento).
 * Pure and small: it ships to the browser. No dependency (Pagefind would need
 * 'wasm-unsafe-eval' in the CSP).
 */
import { tokenScore, tokens } from './search-concelho';

/** Kinds, in the order they are listed when scores tie. */
export const KINDS = ['ajuda', 'apoio', 'recurso', 'documento', 'concelho'] as const;
export type Kind = (typeof KINDS)[number];

/** One index row: [kind, title, summary, url, extra keywords]. Short for a small file. */
export type IndexRow = [kind: Kind, title: string, summary: string, url: string, words: string];

/** An index row with its fields split into words once, ahead of the searches. */
interface Prepared {
  row: IndexRow;
  title: string[];
  words: string[];
  summary: string[];
}

/** One search result, ready to show. */
export interface Hit {
  kind: Kind;
  title: string;
  summary: string;
  url: string;
}

/** Splits the index into words once, when it loads. */
export function prepare(rows: readonly IndexRow[]): Prepared[] {
  return rows.map((row) => ({
    row,
    title: tokens(row[1]),
    words: tokens(row[4]),
    summary: tokens(row[2]),
  }));
}

/** Best score of a query token in a list of tokens, plus a weight for less important fields. */
function best(q: string, list: readonly string[], weight: number): number {
  let s = Infinity;
  for (const t of list) {
    s = Math.min(s, tokenScore(q, t));
    if (s === 0) break;
  }
  return s + weight;
}

/**
 * Pages that match every word typed; when none does, the pages that match the most words.
 * Title matches rank above keyword (synonym) matches, which rank above summary matches.
 */
export function searchSite(query: string, index: readonly Prepared[], limit = 20): Hit[] {
  const q = tokens(query);
  if (!q.length) return [];
  // Pages with at least one matching word, how many words matched, and the total score.
  const scored: { p: Prepared; matched: number; score: number }[] = [];
  for (const p of index) {
    let matched = 0;
    let score = 0;
    for (const qt of q) {
      const s = Math.min(best(qt, p.title, 0), best(qt, p.words, 1), best(qt, p.summary, 2));
      if (s === Infinity) continue;
      matched++;
      score += s;
    }
    if (matched) scored.push({ p, matched, score });
  }
  // Most words matched by any page: only those pages are shown.
  const most = Math.max(0, ...scored.map((x) => x.matched));
  return scored
    .filter((x) => x.matched === most)
    .sort(
      (a, b) =>
        a.score - b.score ||
        KINDS.indexOf(a.p.row[0]) - KINDS.indexOf(b.p.row[0]) ||
        a.p.row[1].localeCompare(b.p.row[1], 'pt'),
    )
    .slice(0, limit)
    .map(({ p: { row } }) => ({ kind: row[0], title: row[1], summary: row[2], url: row[3] }));
}

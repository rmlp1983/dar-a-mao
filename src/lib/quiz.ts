/**
 * F2 — Questionnaire options, shared by the pages (build time) and the browser script.
 * Codes are neutral (ADR 002): ?c=a3&l=1317 says nothing to someone reading the history.
 */
import { t, type Locale } from '../i18n';

export { NO_PLACE } from './quiz-codes';

/** Question 4 (optional): only reorders and highlights, never hides help. */
export const SITUATIONS = [
  { id: 'criancas', audiences: ['criancas'] },
  { id: 'idosos', audiences: ['idosos'] },
  { id: 'deficiencia', audiences: ['deficiencia'] },
  { id: 'sem-abrigo', audiences: ['sem-abrigo'] },
  { id: 'migrantes', audiences: ['migrantes'] },
] as const;

/** The label of a situation option (question 4), in the page language. */
export const situationLabel = (id: (typeof SITUATIONS)[number]['id'], locale: Locale) =>
  t(locale, `quiz.situation.${id}`);

/** The category fields the questionnaire needs. */
interface Category {
  id: string;
  code: string;
  name: string;
  quizLabel?: string | undefined;
  en?: { name: string; quizLabel: string } | undefined;
  sensitive?: boolean | undefined;
}

/** The label of a need as a questionnaire answer, in the page language. */
export function needLabel(c: Category, locale: Locale): string {
  return locale === 'en' && c.en ? c.en.quizLabel : (c.quizLabel ?? c.name);
}

/** The name of a need (headings), in the page language. */
export function needName(c: Category, locale: Locale): string {
  return locale === 'en' && c.en ? c.en.name : c.name;
}

/** Question 2 options: every category except "emergência" (question 1 covers it). */
export function quizCategories<T extends Category>(categories: readonly T[]): T[] {
  return categories.filter((c) => c.id !== 'emergencia');
}

/** The municipality fields the questionnaire needs. */
interface PlaceLike {
  code: string;
  name: string;
  distrito: string;
  region: string;
}

/** Municipalities grouped for a <select>: mainland by district, then the autonomous regions. */
export function placeGroups<T extends PlaceLike>(places: readonly T[], locale: Locale = 'pt') {
  // Mainland districts first (alphabetically), then the Azores, then Madeira.
  const key = (p: T) =>
    p.region === 'acores' ? '1' : p.region === 'madeira' ? '2' : `0${p.distrito}`;
  // Group heading: "Açores", "Madeira" or "Distrito de <name>".
  const label = (k: string) =>
    k === '1'
      ? t(locale, 'place.acores')
      : k === '2'
        ? t(locale, 'place.madeira')
        : t(locale, 'place.district', { name: k.slice(1) });
  // Municipalities by group key.
  const groups = new Map<string, T[]>();
  for (const p of places) groups.set(key(p), [...(groups.get(key(p)) ?? []), p]);
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'pt'))
    .map(([k, items]) => ({
      group: label(k),
      items: items.sort((a, b) => a.name.localeCompare(b.name, 'pt')),
    }));
}

/** Option label that tells apart municipalities with the same name (Lagoa, Calheta). */
export function placeLabel<T extends PlaceLike>(p: T, all: readonly T[]): string {
  // Two or more municipalities share this name, so the district is added.
  const twins = all.filter((x) => x.name === p.name).length > 1;
  return twins ? `${p.name} (${p.distrito})` : p.name;
}

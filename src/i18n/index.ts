import { en } from './en';
import { fill } from './fill';
import { pt, type UiKey } from './pt';

/** Languages the pages are built in. */
export type Locale = 'pt' | 'en';
export type { UiKey };

/** Every language, Portuguese first (the default). */
export const LOCALES: readonly Locale[] = ['pt', 'en'];

/** Page dictionaries, by language. */
const dictionaries: Record<Locale, Record<UiKey, string>> = { pt, en };

/** BCP 47 tag for the `lang` attribute. */
export const htmlLang: Record<Locale, string> = { pt: 'pt-PT', en: 'en' };

/**
 * Text direction per language. Both are left-to-right today; a right-to-left language
 * (e.g. Arabic, phase 2) only needs an entry here, because the CSS uses logical
 * properties (margin-inline, padding-inline, inset-inline).
 */
export const htmlDir: Record<Locale, 'ltr' | 'rtl'> = { pt: 'ltr', en: 'ltr' };

/** An interface string in a language, with its {placeholders} filled. */
export function t(locale: Locale, key: UiKey, vars?: Record<string, string | number>): string {
  return fill(dictionaries[locale][key], vars);
}

/** "a, b e c" / "a, b and c". */
export function listJoin(locale: Locale, items: readonly string[]): string {
  if (items.length < 2) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} ${locale === 'en' ? 'and' : 'e'} ${items.at(-1)}`;
}

export { fill };

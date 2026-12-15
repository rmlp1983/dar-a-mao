/**
 * F11 — Pages that exist in both languages, and the address of each version. Pages not
 * listed here exist only in Portuguese. Used for hreflang links and the language switch.
 */
import type { Locale } from './index';

/** The Portuguese and English address of each page that exists in both languages. */
export const localized = {
  home: { pt: '/', en: '/en' },
  urgent: { pt: '/ajuda-urgente', en: '/en/urgent-help' },
  quiz: { pt: '/encontrar-ajuda', en: '/en/find-help' },
  results: { pt: '/resultados', en: '/en/results' },
} as const satisfies Record<string, Record<Locale, string>>;

/** A page that exists in both languages. */
export type LocalizedPage = keyof typeof localized;
/** The address of a page in each language, for hreflang and the language switch. */
export type Alternates = Record<Locale, string>;

/** Question 3 without JavaScript. */
export const quizStep = (locale: Locale, code: string): string =>
  `${localized.quiz[locale]}/${code}`;

/** Pre-built results without JavaScript (the host rewrites /resultados?c=&l= to these). */
export const resultsPage = (locale: Locale, l: string, c: string): string =>
  locale === 'pt' ? `/r/${l}/${c}` : `/en/r/${l}/${c}`;

/** The result cards of national services, in the language of the interface (saved for offline use). */
export const cardsFile: Record<Locale, string> = { pt: '/d/cartoes', en: '/d/cards-en' };

/**
 * The result cards of every local and regional service. The same file for everyone, so the
 * chosen place never leaves the device (ADR 002); downloaded when the questionnaire opens and
 * then kept for offline use. Packed as data (src/lib/card-pack.ts, ADR 003). Too large to download on every first visit.
 */
export const localCardsFile: Record<Locale, string> = {
  pt: '/d/cartoes-locais.json',
  en: '/d/local-cards-en.json',
};

/** Both language versions of a page. */
export function alternatesFor(page: LocalizedPage): Alternates {
  return localized[page];
}

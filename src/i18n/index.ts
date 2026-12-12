import { en } from './en';
import { pt, type UiKey } from './pt';

export type Locale = 'pt' | 'en';

const dictionaries: Record<Locale, Record<UiKey, string>> = { pt, en };

/** BCP 47 tag for the `lang` attribute. */
export const htmlLang: Record<Locale, string> = { pt: 'pt-PT', en: 'en' };

export function t(locale: Locale, key: UiKey): string {
  return dictionaries[locale][key];
}

import type { OpeningHours } from './data/schema';

/** "800202148" → "800 202 148"; "116006" → "116 006"; short numbers unchanged. */
export function formatPhone(number: string): string {
  if (/^\d{9}$/.test(number)) return number.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
  if (/^116\d{3}$/.test(number)) return number.replace(/(\d{3})(\d{3})/, '$1 $2');
  return number;
}

/** Languages the interface is written in. */
type Lang = 'pt' | 'en';

/** Day names used to describe opening hours, by language. */
const DAY_NAMES: Record<Lang, Record<string, string>> = {
  pt: {
    mo: 'segunda',
    tu: 'terça',
    we: 'quarta',
    th: 'quinta',
    fr: 'sexta',
    sa: 'sábado',
    su: 'domingo',
    ph: 'feriados',
  },
  en: {
    mo: 'Monday',
    tu: 'Tuesday',
    we: 'Wednesday',
    th: 'Thursday',
    fr: 'Friday',
    sa: 'Saturday',
    su: 'Sunday',
    ph: 'public holidays',
  },
};
/** The phrases that build an opening-hours sentence, by language. */
const WORDS = {
  pt: {
    every: 'Todos os dias',
    everyPh: 'Todos os dias, incluindo feriados',
    weekdays: 'Dias úteis',
    and: 'e',
    span: (a: string, b: string) => `das ${a} às ${b}`,
    always: '24 horas, todos os dias',
    unknown: 'Horário por confirmar',
  },
  en: {
    every: 'Every day',
    everyPh: 'Every day, including public holidays',
    weekdays: 'Weekdays',
    and: 'and',
    span: (a: string, b: string) => `${a} to ${b}`,
    always: '24 hours, every day',
    unknown: 'Hours to be confirmed',
  },
} as const;
/** Monday to Friday, written "Dias úteis" when a period covers exactly these. */
const WEEKDAYS = ['mo', 'tu', 'we', 'th', 'fr'];
/** Every day of the week (public holidays are listed separately as "ph"). */
const ALL_DAYS = [...WEEKDAYS, 'sa', 'su'];

/** Describes a set of days: "Todos os dias", "Dias úteis" or a list ("Sábado e domingo"). */
function describeDays(days: string[], lang: Lang): string {
  const w = WORDS[lang];
  const set = new Set(days);
  // True when every day of the list is in the period.
  const has = (list: string[]) => list.every((d) => set.has(d));
  if (has(ALL_DAYS)) return set.has('ph') ? w.everyPh : w.every;
  if (has(WEEKDAYS) && set.size === 5) return w.weekdays;
  const names = days.map((d) => DAY_NAMES[lang][d] ?? d);
  const text =
    names.length > 1 ? `${names.slice(0, -1).join(', ')} ${w.and} ${names.at(-1)}` : names[0]!;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "09:00" → "9h" (pt) or "9:00" (en). */
export const clock = (t: string, lang: Lang = 'pt') =>
  lang === 'en'
    ? t.replace(/^0(?=\d)/, '')
    : t
        .replace(/^0(?=\d)/, '')
        .replace(':00', 'h')
        .replace(':', 'h');

/** Plain-language opening hours, e.g. "Dias úteis, das 9h às 18h". Notes stay as written. */
export function describeHours(hours: OpeningHours, lang: Lang = 'pt'): string {
  const w = WORDS[lang];
  if (hours === '24h') return w.always;
  if (hours === 'desconhecido') return w.unknown;
  // Consecutive periods on the same days share one sentence: "Dias úteis, das 9h às 13h e das 14h às 17h".
  const groups: { days: string[]; spans: string[] }[] = [];
  for (const p of hours.periods) {
    const span = w.span(clock(p.opens, lang), clock(p.closes, lang));
    const last = groups.at(-1);
    if (last && last.days.join() === p.days.join()) last.spans.push(span);
    else groups.push({ days: p.days, spans: [span] });
  }
  const parts = groups.map((g) => `${describeDays(g.days, lang)}, ${g.spans.join(` ${w.and} `)}`);
  return [parts.join('; '), hours.note].filter(Boolean).join('. ');
}

/** Short month names, for "Verificado em dez/2026". */
const MONTHS: Record<Lang, string[]> = {
  pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

/** "2026-12-12" → "dez/2026" (secção F3: "Verificado em mmm/aaaa") or "Dec 2026". */
export function monthYear(iso: string, lang: Lang = 'pt'): string {
  const [y, m] = iso.split('-');
  const month = MONTHS[lang][Number(m) - 1];
  return lang === 'en' ? `${month} ${y}` : `${month}/${y}`;
}

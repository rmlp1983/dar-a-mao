import type { OpeningHours } from './data/schema';

/** "800202148" → "800 202 148"; "116006" → "116 006"; short numbers unchanged. */
export function formatPhone(number: string): string {
  if (/^\d{9}$/.test(number)) return number.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
  if (/^116\d{3}$/.test(number)) return number.replace(/(\d{3})(\d{3})/, '$1 $2');
  return number;
}

const DAY_NAMES: Record<string, string> = {
  mo: 'segunda',
  tu: 'terça',
  we: 'quarta',
  th: 'quinta',
  fr: 'sexta',
  sa: 'sábado',
  su: 'domingo',
  ph: 'feriados',
};
const WEEKDAYS = ['mo', 'tu', 'we', 'th', 'fr'];
const ALL_DAYS = [...WEEKDAYS, 'sa', 'su'];

function describeDays(days: string[]): string {
  const set = new Set(days);
  const has = (list: string[]) => list.every((d) => set.has(d));
  if (has(ALL_DAYS)) return set.has('ph') ? 'Todos os dias, incluindo feriados' : 'Todos os dias';
  if (has(WEEKDAYS) && set.size === 5) return 'Dias úteis';
  const names = days.map((d) => DAY_NAMES[d] ?? d);
  const text = names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names.at(-1)}` : names[0]!;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const hhmm = (t: string) => t.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');

/** Plain-language opening hours, e.g. "Dias úteis, das 9h às 18h". */
export function describeHours(hours: OpeningHours): string {
  if (hours === '24h') return '24 horas, todos os dias';
  if (hours === 'desconhecido') return 'Horário por confirmar';
  const parts = hours.periods.map(
    (p) => `${describeDays(p.days)}, das ${hhmm(p.opens)} às ${hhmm(p.closes)}`,
  );
  return [parts.join('; '), hours.note].filter(Boolean).join('. ');
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** "2026-12-12" → "dez/2026" (secção F3: "Verificado em mmm/aaaa"). */
export function monthYear(iso: string): string {
  const [y, m] = iso.split('-');
  return `${MONTHS[Number(m) - 1]}/${y}`;
}

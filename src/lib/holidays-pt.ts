/**
 * Portuguese public holidays (feriados obrigatórios, Código do Trabalho, art. 234.º).
 * Moveable feasts are computed from Easter. Regional and municipal holidays are not
 * hard-coded: they come from data (verified at the official source) and are passed in.
 */

/** Easter Sunday (Gregorian), anonymous algorithm (Meeus/Jones/Butcher). Returns "YYYY-MM-DD". */
export function easterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(year, month, day);
}

/** Formats year, month and day as YYYY-MM-DD. */
const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** Adds days to an ISO date (UTC arithmetic, no time zone effects). */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/** Holidays on the same date every year: [month, day, name]. */
const FIXED: Array<[number, number, string]> = [
  [1, 1, 'Ano Novo'],
  [4, 25, 'Dia da Liberdade'],
  [5, 1, 'Dia do Trabalhador'],
  [6, 10, 'Dia de Portugal'],
  [8, 15, 'Assunção de Nossa Senhora'],
  [10, 5, 'Implantação da República'],
  [11, 1, 'Dia de Todos os Santos'],
  [12, 1, 'Restauração da Independência'],
  [12, 8, 'Imaculada Conceição'],
  [12, 25, 'Natal'],
];

/** Holidays already computed, by year. */
const cache = new Map<number, Map<string, string>>();

/** National public holidays of a year: date → name. */
export function nationalHolidays(year: number): Map<string, string> {
  const hit = cache.get(year);
  if (hit) return hit;
  const easter = easterSunday(year);
  const map = new Map<string, string>(FIXED.map(([m, d, name]) => [iso(year, m, d), name]));
  map.set(addDays(easter, -2), 'Sexta-feira Santa');
  map.set(easter, 'Domingo de Páscoa');
  map.set(addDays(easter, 60), 'Corpo de Deus');
  cache.set(year, map);
  return map;
}

/** True when the date is a national holiday or one of the extra (regional/municipal) dates. */
export function isHoliday(date: string, extra: readonly string[] = []): boolean {
  return nationalHolidays(Number(date.slice(0, 4))).has(date) || extra.includes(date);
}

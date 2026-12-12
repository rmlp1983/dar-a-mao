/**
 * "Aberto agora" (F3, secção 11.4). Runs on the device. Pure functions: the clock is passed in.
 *
 * - Wall-clock time in Europe/Lisbon, Atlantic/Azores or Atlantic/Madeira (DST via Intl).
 * - Periods may cross midnight (15:30–00:30).
 * - On a public holiday only periods listing "ph" apply. If no period mentions "ph",
 *   we do not guess: the status is "holiday-unknown" ("O horário pode variar").
 */
import { ct, type ClientLocale } from '../i18n/client';
import { clock } from './format';
import { addDays, isHoliday } from './holidays-pt';

export type Day = 'mo' | 'tu' | 'we' | 'th' | 'fr' | 'sa' | 'su' | 'ph';
export interface Period {
  days: Day[];
  opens: string;
  closes: string;
}
export type Hours = '24h' | 'desconhecido' | { periods: Period[]; note?: string | undefined };
export type TimeZone = 'Europe/Lisbon' | 'Atlantic/Azores' | 'Atlantic/Madeira';

export type Status =
  | { kind: 'open'; closesAt?: string | undefined; always?: boolean }
  | { kind: 'closed'; opensAt?: string | undefined; opensDay?: 'today' | 'tomorrow' | undefined }
  | { kind: 'unknown' }
  | { kind: 'holiday-unknown' };

const WEEK: Day[] = ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'];

/** Local date ("YYYY-MM-DD"), minutes since midnight and weekday in a time zone. */
export function localParts(now: Date, timeZone: TimeZone) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  const date = `${get('year')}-${get('month')}-${get('day')}`;
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const weekday = WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]!;
  return { date, minutes: Number(get('hour')) * 60 + Number(get('minute')), weekday };
}

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number) as [number, number];
  return h * 60 + m;
};

/** Periods that apply on a date, or null when it is a holiday without "ph" information. */
function periodsFor(
  periods: Period[],
  date: string,
  weekday: Day,
  holidays: readonly string[],
): Period[] | null {
  if (isHoliday(date, holidays)) {
    const ph = periods.filter((p) => p.days.includes('ph'));
    return ph.length ? ph : null;
  }
  return periods.filter((p) => p.days.includes(weekday));
}

const prevWeekday = (d: Day): Day => WEEK[(WEEK.indexOf(d) + 6) % 7]!;
const nextWeekday = (d: Day): Day => WEEK[(WEEK.indexOf(d) + 1) % 7]!;

export function openStatus(
  hours: Hours,
  now: Date,
  timeZone: TimeZone = 'Europe/Lisbon',
  holidays: readonly string[] = [],
): Status {
  if (hours === '24h') return { kind: 'open', always: true };
  if (hours === 'desconhecido') return { kind: 'unknown' };

  const { date, minutes, weekday } = localParts(now, timeZone);
  const today = periodsFor(hours.periods, date, weekday, holidays);
  const yesterday = periodsFor(hours.periods, addDays(date, -1), prevWeekday(weekday), holidays);

  // A period from yesterday that crosses midnight may still be running.
  for (const p of yesterday ?? []) {
    const o = toMin(p.opens);
    const c = toMin(p.closes);
    if (c <= o && minutes < c) return { kind: 'open', closesAt: p.closes };
  }
  if (today === null) return { kind: 'holiday-unknown' };

  for (const p of today) {
    const o = toMin(p.opens);
    const c = toMin(p.closes);
    const crosses = c <= o;
    if (minutes >= o && (crosses || minutes < c)) return { kind: 'open', closesAt: p.closes };
  }

  const later = today
    .map((p) => p.opens)
    .filter((o) => toMin(o) > minutes)
    .sort();
  if (later.length) return { kind: 'closed', opensAt: later[0], opensDay: 'today' };

  const tomorrow = periodsFor(hours.periods, addDays(date, 1), nextWeekday(weekday), holidays);
  const first = (tomorrow ?? []).map((p) => p.opens).sort()[0];
  if (first) return { kind: 'closed', opensAt: first, opensDay: 'tomorrow' };
  return { kind: 'closed' };
}

/** Short plain-language label for a status, in the page language. */
export function statusLabel(s: Status, locale: ClientLocale = 'pt'): string {
  const time = (t: string) => clock(t, locale);
  switch (s.kind) {
    case 'open':
      if (s.always) return ct('open.always', {}, locale);
      return s.closesAt
        ? ct('open.closes', { time: time(s.closesAt) }, locale)
        : ct('open.open', {}, locale);
    case 'closed':
      if (!s.opensAt) return ct('closed.closed', {}, locale);
      return ct(
        s.opensDay === 'tomorrow' ? 'closed.tomorrow' : 'closed.today',
        { time: time(s.opensAt) },
        locale,
      );
    case 'holiday-unknown':
      return ct('holiday', {}, locale);
    default:
      return ct('hours.unknown', {}, locale);
  }
}

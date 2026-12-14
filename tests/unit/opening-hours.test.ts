/** Holidays in Portugal and the "aberto agora" status (src/lib/holidays-pt.ts, opening-hours.ts). */
import { describe, expect, it } from 'vitest';
import { addDays, easterSunday, isHoliday, nationalHolidays } from '../../src/lib/holidays-pt';
import { localParts, openStatus, statusLabel, type Hours } from '../../src/lib/opening-hours';

/** Open on weekdays 09:00–18:00. */
const WEEKDAYS = {
  periods: [{ days: ['mo', 'tu', 'we', 'th', 'fr'], opens: '09:00', closes: '18:00' }],
} as Hours;
/** Open every day 15:30–00:30, past midnight. */
const EVENINGS = {
  periods: [{ days: ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'], opens: '15:30', closes: '00:30' }],
} as Hours;

/** A UTC instant. Lisbon is UTC+0 in winter and UTC+1 in summer; Azores is one hour behind. */
const at = (isoUtc: string) => new Date(isoUtc);

describe('Easter and national holidays', () => {
  it.each([
    [2024, '2024-03-31'],
    [2025, '2025-04-20'],
    [2026, '2026-04-05'],
    [2027, '2027-03-28'],
    [2028, '2028-04-16'],
    [2038, '2038-04-25'],
  ])('Easter %i is %s', (y, d) => expect(easterSunday(y)).toBe(d));

  it('derives the moveable holidays from Easter', () => {
    const h = nationalHolidays(2027);
    expect(h.get('2027-03-26')).toBe('Sexta-feira Santa');
    expect(h.get('2027-03-28')).toBe('Domingo de Páscoa');
    expect(h.get('2027-05-27')).toBe('Corpo de Deus');
    expect(h.size).toBe(13);
  });

  it('knows fixed holidays and extra (municipal) dates', () => {
    expect(isHoliday('2026-12-08')).toBe(true);
    expect(isHoliday('2026-12-09')).toBe(false);
    expect(isHoliday('2027-06-24', ['2027-06-24'])).toBe(true);
  });

  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  });
});

describe('local time', () => {
  it('follows daylight saving time in Lisbon', () => {
    expect(localParts(at('2027-01-15T09:30:00Z'), 'Europe/Lisbon').minutes).toBe(9 * 60 + 30);
    expect(localParts(at('2027-07-15T09:30:00Z'), 'Europe/Lisbon').minutes).toBe(10 * 60 + 30);
  });

  it('is one hour behind in the Azores', () => {
    const p = localParts(at('2027-07-15T09:30:00Z'), 'Atlantic/Azores');
    expect(p.minutes).toBe(9 * 60 + 30);
  });

  it('handles the spring-forward night (28 March 2027, 01:00 UTC)', () => {
    expect(localParts(at('2027-03-28T00:59:00Z'), 'Europe/Lisbon').minutes).toBe(59);
    expect(localParts(at('2027-03-28T01:00:00Z'), 'Europe/Lisbon').minutes).toBe(120);
  });

  it('returns the weekday of the local date, not of UTC', () => {
    // 23:30 UTC on Sunday is 00:30 Monday in Lisbon summer time.
    expect(localParts(at('2027-07-11T23:30:00Z'), 'Europe/Lisbon').weekday).toBe('mo');
  });
});

describe('openStatus', () => {
  it('24h and unknown', () => {
    expect(openStatus('24h', new Date())).toEqual({ kind: 'open', always: true });
    expect(openStatus('desconhecido', new Date())).toEqual({ kind: 'unknown' });
  });

  it('open on a weekday morning (winter)', () => {
    // Wednesday 13 January 2027, 10:00 in Lisbon.
    expect(openStatus(WEEKDAYS, at('2027-01-13T10:00:00Z'))).toEqual({
      kind: 'open',
      closesAt: '18:00',
    });
  });

  it('respects summer time: 17:30 UTC is 18:30 in Lisbon, already closed', () => {
    const s = openStatus(WEEKDAYS, at('2027-07-14T17:30:00Z'));
    expect(s).toEqual({ kind: 'closed', opensAt: '09:00', opensDay: 'tomorrow' });
  });

  it('closes exactly at closing time', () => {
    expect(openStatus(WEEKDAYS, at('2027-01-13T18:00:00Z')).kind).toBe('closed');
    expect(openStatus(WEEKDAYS, at('2027-01-13T17:59:00Z')).kind).toBe('open');
  });

  it('before opening on the same day', () => {
    expect(openStatus(WEEKDAYS, at('2027-01-13T07:00:00Z'))).toEqual({
      kind: 'closed',
      opensAt: '09:00',
      opensDay: 'today',
    });
  });

  it('weekend: closed, without a next opening tomorrow on Saturday', () => {
    expect(openStatus(WEEKDAYS, at('2027-01-16T10:00:00Z'))).toEqual({ kind: 'closed' });
    expect(openStatus(WEEKDAYS, at('2027-01-17T10:00:00Z'))).toEqual({
      kind: 'closed',
      opensAt: '09:00',
      opensDay: 'tomorrow',
    });
  });

  it('periods that cross midnight', () => {
    // 00:15 on Thursday: still yesterday evening's shift.
    expect(openStatus(EVENINGS, at('2027-01-14T00:15:00Z'))).toEqual({
      kind: 'open',
      closesAt: '00:30',
    });
    expect(openStatus(EVENINGS, at('2027-01-14T00:45:00Z')).kind).toBe('closed');
    expect(openStatus(EVENINGS, at('2027-01-13T23:00:00Z'))).toEqual({
      kind: 'open',
      closesAt: '00:30',
    });
  });

  it('on a holiday without "ph" information it does not guess', () => {
    // Tuesday 8 December 2026 (Imaculada Conceição), 10:00.
    expect(openStatus(WEEKDAYS, at('2026-12-08T10:00:00Z'))).toEqual({ kind: 'holiday-unknown' });
  });

  it('on a holiday uses the "ph" periods when given', () => {
    const h: Hours = {
      periods: [
        { days: ['mo', 'tu', 'we', 'th', 'fr'], opens: '09:00', closes: '18:00' },
        { days: ['ph'], opens: '10:00', closes: '13:00' },
      ],
    };
    expect(openStatus(h, at('2026-12-08T11:00:00Z'))).toEqual({ kind: 'open', closesAt: '13:00' });
    expect(openStatus(h, at('2026-12-08T15:00:00Z')).kind).toBe('closed');
  });

  it('Good Friday and Corpus Christi are holidays (moveable)', () => {
    expect(openStatus(WEEKDAYS, at('2027-03-26T10:00:00Z')).kind).toBe('holiday-unknown');
    expect(openStatus(WEEKDAYS, at('2027-05-27T10:00:00Z')).kind).toBe('holiday-unknown');
  });

  it('municipal holidays come from data', () => {
    // 24 June 2027 (Thursday), São João in Porto: passed in as an extra date.
    expect(openStatus(WEEKDAYS, at('2027-06-24T09:30:00Z')).kind).toBe('open');
    expect(
      openStatus(WEEKDAYS, at('2027-06-24T09:30:00Z'), 'Europe/Lisbon', ['2027-06-24']).kind,
    ).toBe('holiday-unknown');
  });

  it('uses the Azores time zone for services there', () => {
    // 17:30 UTC in July: 18:30 in Lisbon (closed) but 17:30 in Ponta Delgada (open).
    expect(openStatus(WEEKDAYS, at('2027-07-14T17:30:00Z'), 'Atlantic/Azores').kind).toBe('open');
  });
});

describe('statusLabel', () => {
  it.each([
    [{ kind: 'open', always: true }, 'Aberto agora · 24 horas'],
    [{ kind: 'open', closesAt: '18:00' }, 'Aberto agora · fecha às 18h'],
    [{ kind: 'open', closesAt: '00:30' }, 'Aberto agora · fecha às 0h30'],
    [
      { kind: 'closed', opensAt: '09:30', opensDay: 'tomorrow' },
      'Fechado agora · abre amanhã às 9h30',
    ],
    [{ kind: 'closed' }, 'Fechado agora'],
    [{ kind: 'holiday-unknown' }, 'Hoje é feriado · o horário pode variar'],
    [{ kind: 'unknown' }, 'Horário por confirmar'],
  ] as const)('%o', (s, label) => expect(statusLabel(s)).toBe(label));
});

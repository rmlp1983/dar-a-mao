/** Formatting of phone numbers, opening hours and dates for display (src/lib/format.ts). */
import { describe, expect, it } from 'vitest';
import { describeHours, formatPhone, monthYear } from '../../src/lib/format';

describe('formatPhone', () => {
  it.each([
    ['800202148', '800 202 148'],
    ['808242424', '808 242 424'],
    ['116006', '116 006'],
    ['112', '112'],
    ['1411', '1411'],
    ['3060', '3060'],
  ])('%s → %s', (input, out) => expect(formatPhone(input)).toBe(out));
});

describe('describeHours', () => {
  it('handles 24h and unknown hours', () => {
    expect(describeHours('24h')).toBe('24 horas, todos os dias');
    expect(describeHours('desconhecido')).toBe('Horário por confirmar');
  });

  it('describes weekdays', () => {
    expect(
      describeHours({
        periods: [{ days: ['mo', 'tu', 'we', 'th', 'fr'], opens: '09:00', closes: '18:00' }],
      }),
    ).toBe('Dias úteis, das 9h às 18h');
  });

  it('describes every day with minutes and a note', () => {
    expect(
      describeHours({
        periods: [
          { days: ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'], opens: '15:30', closes: '00:30' },
        ],
        note: 'Pode variar em feriados',
      }),
    ).toBe('Todos os dias, das 15h30 às 0h30. Pode variar em feriados');
  });

  it('lists specific days', () => {
    expect(
      describeHours({ periods: [{ days: ['sa', 'su'], opens: '10:00', closes: '13:00' }] }),
    ).toBe('Sábado e domingo, das 10h às 13h');
  });

  it('joins a lunch break into one sentence, and keeps different days apart', () => {
    const wd: ('mo' | 'tu' | 'we' | 'th' | 'fr')[] = ['mo', 'tu', 'we', 'th', 'fr'];
    expect(
      describeHours({
        periods: [
          { days: wd, opens: '09:00', closes: '13:00' },
          { days: wd, opens: '14:00', closes: '17:00' },
          { days: ['we'], opens: '09:30', closes: '12:30' },
        ],
      }),
    ).toBe('Dias úteis, das 9h às 13h e das 14h às 17h; Quarta, das 9h30 às 12h30');
    expect(
      describeHours(
        {
          periods: [
            { days: wd, opens: '09:00', closes: '13:00' },
            { days: wd, opens: '14:00', closes: '17:00' },
          ],
        },
        'en',
      ),
    ).toBe('Weekdays, 9:00 to 13:00 and 14:00 to 17:00');
  });
});

it('formats month/year', () => {
  expect(monthYear('2026-12-12')).toBe('dez/2026');
  expect(monthYear('2027-01-03')).toBe('jan/2027');
});

/** Translations (F11): both languages complete and consistent, and formatting per language. */
import { describe, expect, it } from 'vitest';
import { en } from '../../src/i18n/en';
import { pt } from '../../src/i18n/pt';
import { fill, listJoin, t } from '../../src/i18n';
import { ct } from '../../src/i18n/client';
import { describeHours, monthYear } from '../../src/lib/format';
import { statusLabel } from '../../src/lib/opening-hours';
import { shareText } from '../../src/lib/share-text';
import { placeGroups } from '../../src/lib/quiz';

/** The {placeholders} in a string, sorted, to compare Portuguese and English. */
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('dictionaries', () => {
  it('have the same keys and the same placeholders in both languages', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(pt).sort());
    for (const key of Object.keys(pt) as (keyof typeof pt)[]) {
      expect(placeholders(en[key]), key).toEqual(placeholders(pt[key]));
    }
  });

  it('have no empty English strings', () => {
    for (const [key, value] of Object.entries(en)) expect(value.trim(), key).not.toBe('');
  });

  it('fill placeholders and join lists per language', () => {
    expect(t('en', 'channel.call', { number: '144' })).toBe('Call 144');
    expect(t('pt', 'results.group.local', { place: 'Braga' })).toBe('Em Braga');
    expect(fill('{a} {b}', { a: 1 })).toBe('1 {b}');
    expect(listJoin('pt', ['Comida', 'Casa', 'Saúde'])).toBe('Comida, Casa e Saúde');
    expect(listJoin('en', ['Food', 'Housing'])).toBe('Food and Housing');
  });

  it('give the browser scripts both languages', () => {
    expect(ct('count.many', { n: 3 }, 'pt')).toBe('3 resultados.');
    expect(ct('count.many', { n: 3 }, 'en')).toBe('3 results.');
  });
});

describe('hours, dates and status in English', () => {
  it('describes opening hours', () => {
    expect(describeHours('24h', 'en')).toBe('24 hours, every day');
    expect(
      describeHours(
        { periods: [{ days: ['mo', 'tu', 'we', 'th', 'fr'], opens: '09:00', closes: '17:30' }] },
        'en',
      ),
    ).toBe('Weekdays, 9:00 to 17:30');
    expect(
      describeHours({ periods: [{ days: ['sa', 'su'], opens: '10:00', closes: '13:00' }] }, 'en'),
    ).toBe('Saturday and Sunday, 10:00 to 13:00');
  });

  it('keeps the Portuguese forms by default', () => {
    expect(describeHours('desconhecido')).toBe('Horário por confirmar');
    expect(monthYear('2026-12-12')).toBe('dez/2026');
    expect(monthYear('2026-12-12', 'en')).toBe('Dec 2026');
  });

  it('labels the open status', () => {
    expect(statusLabel({ kind: 'open', closesAt: '18:00' }, 'en')).toBe(
      'Open now · closes at 18:00',
    );
    expect(statusLabel({ kind: 'open', closesAt: '18:00' })).toBe('Aberto agora · fecha às 18h');
    expect(statusLabel({ kind: 'closed', opensAt: '09:00', opensDay: 'tomorrow' }, 'en')).toBe(
      'Closed now · opens tomorrow at 9:00',
    );
  });

  it('writes the share message', () => {
    expect(shareText([{ name: 'A', phone: '144' }], 'en')).toBe(
      'Help contacts:\n\nA\nPhone: 144\n\nIn danger: 112. Social emergency: 144. Free calls, 24 hours.',
    );
  });
});

describe('placeGroups', () => {
  const places = [
    { code: '3101', name: 'Funchal', distrito: 'Ilha da Madeira', region: 'madeira' },
    { code: '4201', name: 'Ponta Delgada', distrito: 'Ilha de São Miguel', region: 'acores' },
    { code: '1317', name: 'Vila Nova de Gaia', distrito: 'Porto', region: 'continente' },
    { code: '0101', name: 'Águeda', distrito: 'Aveiro', region: 'continente' },
  ];
  it('lists mainland districts first, then the Azores and Madeira, in each language', () => {
    expect(placeGroups(places).map((g) => g.group)).toEqual([
      'Distrito de Aveiro',
      'Distrito de Porto',
      'Região Autónoma dos Açores',
      'Região Autónoma da Madeira',
    ]);
    expect(placeGroups(places, 'en').map((g) => g.group)).toEqual([
      'Aveiro district',
      'Porto district',
      'Azores Autonomous Region',
      'Madeira Autonomous Region',
    ]);
  });
});

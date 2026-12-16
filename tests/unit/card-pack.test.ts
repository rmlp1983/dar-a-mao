/** The packed local cards (ADR 003): nothing is lost, and only the wanted cards are built. */
import { describe, expect, it } from 'vitest';
import { unpackCards } from '../../src/lib/card-pack';
import { packCards } from '../../src/lib/card-pack-build';

/** A card with the same kinds of repetition as ResourceCard.astro. */
const card = (name: string, phone: string, address: string, loc: string, extra = '') =>
  `<article data-result data-name="${name}" data-share-phone="${phone}" data-cats="dinheiro habitacao" data-scope="concelhio" data-locs="${loc}">` +
  `<h3>${name}</h3><a href="tel:${phone.replace(/\D/g, '')}">Ligar ${phone}</a>` +
  `<p>${address}</p><a href="https://example.org/?q=${encodeURIComponent(address.replace('&amp;', '&').replace('&#39;', "'"))}">Mapa</a>${extra}</article>`;

const cards = [
  card('Serviço A', '210 000 001', 'Rua d&#39;Alva, 1, 1000-001', '1106'),
  card('Serviço B &amp; C', '210 000 002', 'Largo X &amp; Y, 2, 1000-002', '1317 1312'),
  // Another shape, in the middle: the original order must be kept.
  card('Serviço D', '210 000 003', 'Praça Z, 3, 1000-003', '1106', '<p class="note">Nota</p>'),
  card('Serviço E', '210 000 004', 'Rua $1 $& {0}, 4, 1000-004', '1106'),
];

describe('card-pack', () => {
  it('gives back exactly the same cards, in the same order, also after JSON', () => {
    const packed = JSON.parse(JSON.stringify(packCards(cards)));
    expect(unpackCards(packed)).toEqual(cards);
  });

  it('builds only the cards that are asked for', () => {
    const got = unpackCards(packCards(cards), (m) => m.codes.includes('1106'));
    expect(got).toEqual([cards[0], cards[2], cards[3]]);
  });

  it('gives the scope, needs and municipalities to choose from', () => {
    const seen: unknown[] = [];
    unpackCards(packCards(cards.slice(1, 2)), (m) => !!seen.push(m));
    expect(seen).toEqual([
      { scope: 'concelhio', cats: ['dinheiro', 'habitacao'], codes: ['1317', '1312'] },
    ]);
  });

  it('stores a repeated value once', () => {
    const text = JSON.stringify(packCards([cards[0]!, cards[1]!, cards[3]!]));
    expect(text.split('B &amp; C')).toHaveLength(2);
    expect(text).not.toContain('210000002');
    // What every card has in common ("210 000 00", "tel:") is in the template, not in each value.
    expect(text).not.toContain('210 000 002');
  });

  it('works with no cards', () => {
    expect(unpackCards(packCards([]))).toEqual([]);
  });
});

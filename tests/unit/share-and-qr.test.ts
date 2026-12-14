/** The share message (always ending with 112 and 144) and the QR code drawing. */
import { describe, expect, it } from 'vitest';
import { encode } from 'uqr';
import { qrPath } from '../../src/lib/qr';
import { shareText } from '../../src/lib/share-text';

describe('shareText', () => {
  it('lists names, phones and links, and always ends with 112 and 144', () => {
    const text = shareText([
      { name: 'Cantina A', phone: '220 000 001', url: 'https://x.pt/recurso/a' },
      { name: 'Apoio B', url: 'https://x.pt/apoios/b' },
    ]);
    expect(text).toBe(
      [
        'Contactos de ajuda:',
        'Cantina A\nTelefone: 220 000 001\nhttps://x.pt/recurso/a',
        'Apoio B\nhttps://x.pt/apoios/b',
        'Em perigo: 112. Emergência social: 144. Chamadas gratuitas, 24 horas.',
      ].join('\n\n'),
    );
  });

  it('still gives the emergency numbers with nothing selected', () => {
    expect(shareText([])).toMatch(/112.*144/);
  });
});

describe('qrPath', () => {
  const url = 'https://dar-a-mao.vercel.app/concelho/vila-nova-de-gaia/comida';

  it('draws exactly the dark modules of the code, with a 4-module quiet zone', () => {
    const { data, size } = encode(url, { ecc: 'M', border: 0 });
    const qr = qrPath(url);
    expect(qr.size).toBe(size + 8);
    // Rebuild the matrix from the path and compare.
    const grid = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
    for (const [, x, y, w] of qr.d.matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g)) {
      for (let i = 0; i < Number(w); i++) grid[Number(y) - 4]![Number(x) - 4 + i] = true;
    }
    expect(grid).toEqual(data);
  });

  it('is deterministic and uses only simple path commands', () => {
    expect(qrPath(url)).toEqual(qrPath(url));
    expect(qrPath(url).d).toMatch(/^(M\d+ \d+h\d+v1h-\d+z)+$/);
  });
});

/**
 * QR codes generated locally (never by a third-party service): uqr (MIT, no dependencies)
 * encodes, and this turns the module matrix into one compact SVG path (runs of dark
 * modules per row) instead of one square per module. Used at build time and on the
 * poster page in the browser.
 */
import { encode } from 'uqr';

export interface QrPath {
  /** Side of the square viewBox, quiet zone included. */
  size: number;
  /** SVG path data for the dark modules. */
  d: string;
}

const QUIET = 4; // modules of white border required by the standard

export function qrPath(text: string): QrPath {
  const { data, size } = encode(text, { ecc: 'M', border: 0 });
  let d = '';
  data.forEach((row, y) => {
    let x = 0;
    while (x < size) {
      if (!row[x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < size && row[x]) x++;
      d += `M${start + QUIET} ${y + QUIET}h${x - start}v1h-${x - start}z`;
    }
  });
  return { size: size + 2 * QUIET, d };
}

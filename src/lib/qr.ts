/**
 * QR codes generated locally (never by a third-party service): uqr (MIT, no dependencies)
 * encodes, and this turns the module matrix into one compact SVG path (runs of dark
 * modules per row) instead of one square per module. Used at build time and on the
 * poster page in the browser.
 */
import { encode } from 'uqr';

/** A QR code ready for an <svg>: its viewBox size and one path for all dark modules. */
export interface QrPath {
  /** Side of the square viewBox, quiet zone included. */
  size: number;
  /** SVG path data for the dark modules. */
  d: string;
}

const QUIET = 4; // modules of white border required by the standard

/** Encodes text (a page URL) as a QR code, with medium error correction. */
export function qrPath(text: string): QrPath {
  const { data, size } = encode(text, { ecc: 'M', border: 0 });
  // SVG path data, one rectangle per run of dark modules in a row.
  let d = '';
  data.forEach((row, y) => {
    let x = 0;
    while (x < size) {
      if (!row[x]) {
        x++;
        continue;
      }
      // Start of a run of dark modules: draw it as one rectangle of height 1.
      const start = x;
      while (x < size && row[x]) x++;
      d += `M${start + QUIET} ${y + QUIET}h${x - start}v1h-${x - start}z`;
    }
  });
  return { size: size + 2 * QUIET, d };
}

#!/usr/bin/env node
/**
 * Draws the neutral app icons (public/icon-*.png) from the same shapes as favicon.svg,
 * with no dependency: a tiny rasterizer (4×4 supersampling) and PNG encoder (node:zlib).
 * Run again only if the icon changes:  node scripts/make-icons.mjs
 */
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [0x0b, 0x5d, 0x57];
const FG = [0xf5, 0xb8, 0x41];
// favicon.svg path, as absolute cubic Bézier segments on a 32 × 32 grid.
const CURVES = [
  [
    [9, 17.5],
    [12.5, 17.5],
    [14.5, 15],
    [16, 12],
  ],
  [
    [16, 12],
    [17.5, 15],
    [19.5, 17.5],
    [23, 17.5],
  ],
  [
    [23, 17.5],
    [21, 20.5],
    [18.7, 22.5],
    [16, 24],
  ],
  [
    [16, 24],
    [13.3, 22.5],
    [11, 20.5],
    [9, 17.5],
  ],
];
const polygon = CURVES.flatMap(([p0, p1, p2, p3]) =>
  Array.from({ length: 24 }, (_, i) => {
    const t = i / 24;
    const u = 1 - t;
    const f = (k) =>
      u ** 3 * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t ** 3 * p3[k];
    return [f(0), f(1)];
  }),
);

function inPolygon(x, y) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inRoundedSquare(x, y, r) {
  const cx = Math.min(Math.max(x, r), 32 - r);
  const cy = Math.min(Math.max(y, r), 32 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

function render(size, { maskable }) {
  const px = Buffer.alloc(size * size * 4);
  const S = 4;
  for (let py = 0; py < size; py++) {
    for (let pxl = 0; pxl < size; pxl++) {
      let bg = 0;
      let fg = 0;
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const x = ((pxl + (sx + 0.5) / S) / size) * 32;
          const y = ((py + (sy + 0.5) / S) / size) * 32;
          if (!maskable && !inRoundedSquare(x, y, 8)) continue;
          if (inPolygon(x, y)) fg++;
          else bg++;
        }
      }
      const cover = (bg + fg) / (S * S);
      const o = (py * size + pxl) * 4;
      for (let k = 0; k < 3; k++)
        px[o + k] = cover ? Math.round((BG[k] * bg + FG[k] * fg) / (bg + fg)) : 0;
      px[o + 3] = Math.round(cover * 255);
    }
  }
  return png(size, px);
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++)
    rgba.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

writeFileSync('public/icon-192.png', render(192, { maskable: false }));
writeFileSync('public/icon-512.png', render(512, { maskable: false }));
writeFileSync('public/icon-maskable-512.png', render(512, { maskable: true }));
console.log('✓ public/icon-192.png, icon-512.png, icon-maskable-512.png');

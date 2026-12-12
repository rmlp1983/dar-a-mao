import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Checks WCAG contrast of the colour-token pairs, in the light and dark themes. */
const css = readFileSync('src/styles/tokens.css', 'utf8');
const [lightBlock, darkBlock] = [
  css.slice(0, css.indexOf('@media (prefers-color-scheme: dark)')),
  css.slice(css.indexOf('@media (prefers-color-scheme: dark)')),
];

function tokens(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [, name, hex] of block.matchAll(/--(c-[\w-]+):\s*(#[0-9a-f]{6})/gi)) {
    out[name!] = hex!;
  }
  return out;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

// [foreground, background, minimum ratio]
const TEXT = 4.5;
const UI = 3;
const pairs: [string, string, number][] = [
  ['c-ink', 'c-bg', TEXT],
  ['c-ink', 'c-surface', TEXT],
  ['c-ink-muted', 'c-bg', TEXT],
  ['c-ink-muted', 'c-surface', TEXT],
  ['c-primary', 'c-bg', TEXT],
  ['c-primary', 'c-surface', TEXT],
  ['c-on-primary', 'c-primary', TEXT],
  ['c-on-accent', 'c-accent', TEXT],
  ['c-on-emergency', 'c-emergency', TEXT],
  ['c-on-exit', 'c-exit', TEXT],
  ['c-on-notice', 'c-notice', TEXT],
  ['c-primary', 'c-notice', TEXT],
  ['c-border', 'c-bg', UI],
  ['c-border', 'c-surface', UI],
  ['c-focus', 'c-bg', UI],
  ['c-focus', 'c-surface', UI],
  ['c-on-emergency', 'c-emergency', UI], // focus ring inside the emergency bar
];

describe.each([
  ['light', tokens(lightBlock)],
  ['dark', { ...tokens(lightBlock), ...tokens(darkBlock) }],
])('%s theme contrast', (_theme, t) => {
  it.each(pairs)('%s on %s ≥ %s:1', (fg, bg, min) => {
    expect(t[fg], `missing token ${fg}`).toBeDefined();
    expect(t[bg], `missing token ${bg}`).toBeDefined();
    expect(contrast(t[fg]!, t[bg]!)).toBeGreaterThanOrEqual(min);
  });
});

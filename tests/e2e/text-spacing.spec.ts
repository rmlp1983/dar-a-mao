/** Words never run into links or emphasis in the built pages (scans dist/). */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

/**
 * Astro drops a line break between text and an inline element, so "lê\n<a>" renders as
 * "lê<a>" and the words run together. Write {' '} at the end of the text line instead.
 */
// A letter, digit or punctuation right before an opening tag…
const GLUED_BEFORE = /[\p{L}\p{N}:;,)»”]<(a|strong|em|b|code|abbr|kbd)[\s>]/u;
// …or right after a closing tag.
const GLUED_AFTER = /<\/(a|strong|em|b|code|abbr|kbd)>[\p{L}\p{N}(«“]/u;

/** Every .html file under a folder, recursively. */
function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = join(dir, e.name);
    if (e.isDirectory()) return htmlFiles(full);
    return e.name.endsWith('.html') ? [full] : [];
  });
}

test('links and emphasis are never glued to the surrounding words', () => {
  const glued: string[] = [];
  for (const file of htmlFiles('dist')) {
    // Visible text only: drop scripts, styles and the attributes inside tags.
    const html = readFileSync(file, 'utf8')
      .replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
      .replace(/<(\w+)\s[^>]*>/g, '<$1 >');
    for (const re of [GLUED_BEFORE, GLUED_AFTER]) {
      const m = re.exec(html);
      if (m) glued.push(`${file}: …${html.slice(Math.max(0, m.index - 30), m.index + 30)}…`);
    }
  }
  expect(glued, "add {' '} at the end of the text line before the element").toEqual([]);
});

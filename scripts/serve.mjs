#!/usr/bin/env node
/**
 * Local static server that applies the vercel.json rules used by this project:
 * cleanUrls, headers (CSP, HSTS…), query-based rewrites with named captures, the 404 page and
 * Brotli/gzip compression of text.
 * Used by Playwright so E2E tests see the same behaviour (and CSP) as production.
 * It supports only the patterns this project uses; Vercel stays the reference.
 *
 *   node scripts/serve.mjs [port] [dir]
 */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { constants, createBrotliCompress, createGzip } from 'node:zlib';

// Port, folder to serve, and the Vercel rules to apply.
const PORT = Number(process.argv[2] ?? 4321);
const ROOT = process.argv[3] ?? 'dist';
const config = JSON.parse(readFileSync('vercel.json', 'utf8'));

/** Content type by file extension. */
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

/** "/_astro/(.*)" → /^\/_astro\/(.*)$/ (only literal paths and regex groups are used here). */
const sourceRegex = (source) => new RegExp(`^${source.replace(/\/(?!\()/g, '\\/')}$`);

/** The rewritten path for a request (vercel.json "rewrites" with query conditions), or null. */
function rewrite(pathname, query) {
  for (const r of config.rewrites ?? []) {
    if (!sourceRegex(r.source).test(pathname)) continue;
    // Named captures from the query conditions, used in the destination.
    const groups = {};
    const ok = (r.has ?? []).every((h) => {
      if (h.type !== 'query') return false;
      const value = query.get(h.key);
      if (value === null) return false;
      const m = new RegExp(h.value).exec(value);
      if (!m) return false;
      Object.assign(groups, m.groups);
      return true;
    });
    if (ok) return r.destination.replace(/:(\w+)/g, (_, k) => groups[k] ?? '');
  }
  return null;
}

/** The response headers vercel.json sets for a path. */
function headersFor(pathname) {
  const out = {};
  for (const rule of config.headers ?? []) {
    if (!sourceRegex(rule.source).test(pathname)) continue;
    for (const h of rule.headers) out[h.key] = h.value;
  }
  return out;
}

/** The file to serve for a path (/x, /x.html or /x/index.html), never outside the folder. */
function fileFor(pathname) {
  const safe = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
  const candidates = [join(ROOT, safe), join(ROOT, `${safe}.html`), join(ROOT, safe, 'index.html')];
  return candidates.find((f) => f.startsWith(ROOT) && existsSync(f) && statSync(f).isFile());
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let { pathname } = url;

  // Clean URLs: /page.html redirects to /page.
  if (config.cleanUrls && pathname.endsWith('.html')) {
    res.writeHead(308, { Location: pathname.replace(/(\/index)?\.html$/, '') || '/' });
    return res.end();
  }
  // No trailing slash: /page/ redirects to /page.
  if (config.trailingSlash === false && pathname.length > 1 && pathname.endsWith('/')) {
    res.writeHead(308, { Location: pathname.slice(0, -1) + url.search });
    return res.end();
  }

  // Vercel checks the filesystem before rewrites; only /resultados is rewritten here.
  const target = rewrite(pathname, url.searchParams) ?? pathname;
  const file = fileFor(target === '/' ? '/index.html' : target);
  const headers = headersFor(pathname);
  // Like Vercel: compress text with Brotli (or gzip) when the browser accepts it.
  const accept = String(req.headers['accept-encoding'] ?? '');
  /** Sends a file with the headers, compressed when it is text. */
  const send = (status, path, type) => {
    const encoding = /^(text\/|application\/(json|manifest)|image\/svg)/.test(type)
      ? accept.includes('br')
        ? 'br'
        : accept.includes('gzip')
          ? 'gzip'
          : undefined
      : undefined;
    res.writeHead(status, {
      ...headers,
      'Content-Type': type,
      Vary: 'Accept-Encoding',
      ...(encoding ? { 'Content-Encoding': encoding } : {}),
    });
    const stream = createReadStream(path);
    if (!encoding) return stream.pipe(res);
    // Fast Brotli level: Vercel compresses once and caches, while level 11 on every request
    // took about 2 s for the 3 MB local cards file and slowed the tests.
    stream
      .pipe(
        encoding === 'br'
          ? createBrotliCompress({ params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })
          : createGzip(),
      )
      .pipe(res);
  };
  if (!file) return send(404, join(ROOT, '404.html'), TYPES['.html']);
  send(200, file, TYPES[extname(file)] ?? 'application/octet-stream');
}).listen(PORT, () => console.log(`Serving ${ROOT} on http://localhost:${PORT}`));

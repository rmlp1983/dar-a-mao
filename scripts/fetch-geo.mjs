#!/usr/bin/env node
/**
 * Downloads the 308 Portuguese municipalities from the official CAOP 2025
 * (Direção-Geral do Território) and writes data/geo/concelhos.json.
 *
 * Run manually when a new CAOP version is published: `node scripts/fetch-geo.mjs`.
 * Only codes, names, regions and an approximate centroid are kept (no polygons),
 * so on-device geolocation can pick the nearest municipality without sending
 * coordinates anywhere (ADR 002).
 */
import { writeFileSync, mkdirSync } from 'node:fs';

/** The CAOP edition the file is built from. */
const CAOP_VERSION = 'CAOP2025';
/** Official sources: OGC API for the mainland, WFS for the Azores (two groups) and Madeira. */
const SOURCES = {
  continente: 'https://ogcapi.dgterritorio.gov.pt/collections/municipios/items?f=json&limit=1000',
  raaCenOri: wfs('caop_raa', 'raa_cen_ori_municipios'),
  raaOci: wfs('caop_raa', 'raa_oci_municipios'),
  ram: wfs('caop_ram', 'ram_municipios'),
};

/** The WFS GetFeature URL for one layer, as GeoJSON in latitude/longitude. */
function wfs(workspace, layer) {
  const params = new URLSearchParams({
    service: 'wfs',
    version: '2.0.0',
    request: 'GetFeature',
    typeNames: `${workspace}:${layer}`,
    outputFormat: 'application/json',
    srsName: 'EPSG:4326',
  });
  return `https://geo2.dgterritorio.gov.pt/geoserver/${workspace}/wfs?${params}`;
}

/** Fetches JSON, with a 3-minute timeout (the official servers can be slow). */
async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(180_000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

/** Fetches a FeatureCollection, following OGC API "next" links across pages. */
async function getAllFeatures(url) {
  const features = [];
  let next = url;
  while (next) {
    const page = await getJson(next);
    features.push(...page.features);
    next = page.links?.find((l) => l.rel === 'next')?.href;
  }
  return { features };
}

/** Area-weighted centroid of all outer rings, with lon/lat order auto-detected. */
function centroid(geometry) {
  const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (const [ring] of polys) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x0, y0] = ring[j];
      const [x1, y1] = ring[i];
      const f = x0 * y1 - x1 * y0;
      a += f;
      cx += (x0 + x1) * f;
      cy += (y0 + y1) * f;
    }
  }
  let [x, y] = [cx / (3 * a), cy / (3 * a)];
  // Portugal: longitude is negative, latitude positive. Swap if axis order was lat/lon.
  if (x > 0 && y < 0) [x, y] = [y, x];
  return { lat: round(y), lon: round(x) };
}

/** Rounds a coordinate to 4 decimals (about 10 m), enough to find the nearest municipality. */
const round = (n) => Math.round(n * 1e4) / 1e4;

/** "Vila Nova de Gaia" → "vila-nova-de-gaia". */
export function slugify(text) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** The first property present among several possible names (the layers differ). */
const pick = (p, ...keys) => keys.map((k) => p[k]).find((v) => v != null);

// One row per municipality from every source.
const rows = [];
for (const [region, url] of Object.entries(SOURCES)) {
  const fc = await getAllFeatures(url);
  for (const f of fc.features) {
    const p = f.properties;
    const code = String(pick(p, 'dtmn', 'DTMN', 'dico', 'DICO'));
    const name = pick(p, 'municipio', 'Municipio', 'concelho', 'Concelho');
    const distrito = pick(p, 'distrito_ilha', 'distrito', 'Distrito', 'ilha');
    if (!code || !name) throw new Error(`Unexpected properties in ${region}: ${Object.keys(p)}`);
    rows.push({
      code,
      name,
      distrito,
      nuts3: pick(p, 'nuts3') ?? null,
      region: region === 'continente' ? 'continente' : region === 'ram' ? 'madeira' : 'acores',
      timezone: region.startsWith('raa')
        ? 'Atlantic/Azores'
        : region === 'ram'
          ? 'Atlantic/Madeira'
          : 'Europe/Lisbon',
      centroid: centroid(f.geometry),
    });
  }
}

// Island groups may appear in more than one layer feature: keep one per code.
const byCode = new Map(rows.map((r) => [r.code, r]));
const concelhos = [...byCode.values()].sort((a, b) => a.code.localeCompare(b.code));

// Slugs: unique; names shared by two municipalities (e.g. Lagoa, Calheta) get the district.
const counts = new Map();
for (const c of concelhos) counts.set(slugify(c.name), (counts.get(slugify(c.name)) ?? 0) + 1);
for (const c of concelhos) {
  const base = slugify(c.name);
  c.slug = counts.get(base) > 1 ? `${base}-${slugify(c.distrito)}` : base;
}

if (concelhos.length !== 308) {
  throw new Error(`Expected 308 municipalities, got ${concelhos.length}`);
}

// Write the file the site reads (data/geo/concelhos.json).
mkdirSync('data/geo', { recursive: true });
writeFileSync(
  'data/geo/concelhos.json',
  JSON.stringify(
    {
      source: 'Direção-Geral do Território — Carta Administrativa Oficial de Portugal',
      version: CAOP_VERSION,
      urls: Object.values(SOURCES),
      accessedAt: new Date().toISOString().slice(0, 10),
      note: 'code = DTMN (2-digit district/island + 2-digit municipality). centroid is approximate, for on-device nearest-municipality lookup only.',
      concelhos: concelhos.map(
        ({ code, slug, name, distrito, nuts3, region, timezone, centroid }) => ({
          code,
          slug,
          name,
          distrito,
          nuts3,
          region,
          timezone,
          centroid,
        }),
      ),
    },
    null,
    2,
  ) + '\n',
);
console.log(`✓ ${concelhos.length} municipalities written to data/geo/concelhos.json`);

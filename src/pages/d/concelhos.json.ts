/**
 * Municipalities for the in-browser search and "use my location" (same file for everyone).
 * Rows: [code, name, distrito, nuts3, region, lat, lon].
 */
import { loadConcelhos } from '../../lib/data/load';

/** Builds the compact municipality list (arrays instead of objects keep the file small). */
export function GET() {
  const { concelhos } = loadConcelhos();
  const rows = concelhos.map((c) => [
    c.code,
    c.name,
    c.distrito,
    c.nuts3,
    c.region,
    c.centroid.lat,
    c.centroid.lon,
  ]);
  return new Response(JSON.stringify(rows), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

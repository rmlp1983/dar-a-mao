/**
 * Loads and validates everything under data/ (build time only, never shipped).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parse } from 'yaml';
import { concelhos as concelhosSchema, taxonomy as taxonomySchema } from './schema.ts';
import { validateDataset, type DatasetResult, type RawFile } from './validate.ts';

/** Reference data (taxonomy, geography): always from data/. */
const DATA_DIR = 'data';
/**
 * Records (resources, benefits, documents). DATA_DIR points elsewhere only for the
 * E2E fixtures build (tests/fixtures/data); astro.config.mjs refuses it on Vercel.
 */
export const RECORDS_DIR = process.env.DATA_DIR || DATA_DIR;

/** Reads and parses one YAML file. */
function readYaml(path: string): unknown {
  return parse(readFileSync(path, 'utf8'));
}

/** Reads every YAML record in a folder of RECORDS_DIR, in file-name order. */
function readDir(dir: string): RawFile[] {
  const full = join(RECORDS_DIR, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full)
    .filter((f) => /\.ya?ml$/.test(f))
    .sort()
    .map((f) => ({
      file: `${RECORDS_DIR}/${dir}/${f}`,
      expectedId: basename(f).replace(/\.ya?ml$/, ''),
      data: readYaml(join(full, f)),
    }));
}

/** Today's date in Lisbon, or BUILD_DATE (YYYY-MM-DD) when set, for reproducible builds. */
export function today(): string {
  if (process.env.BUILD_DATE) return process.env.BUILD_DATE;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date());
}

/** Reads and validates data/taxonomy.yaml (needs, sub-topics and audiences). */
export function loadTaxonomy() {
  return taxonomySchema.parse(readYaml(join(DATA_DIR, 'taxonomy.yaml')));
}

/** Reads and validates the 308 municipalities in data/geo/concelhos.json. */
export function loadConcelhos() {
  const raw = JSON.parse(readFileSync(join(DATA_DIR, 'geo', 'concelhos.json'), 'utf8'));
  return concelhosSchema.parse(raw);
}

/** Everything the pages need: validated records, taxonomy, geography and the build date. */
export type Dataset = DatasetResult & {
  taxonomy: ReturnType<typeof loadTaxonomy>;
  geo: ReturnType<typeof loadConcelhos>;
  today: string;
};

/** The dataset is loaded once per build and reused by every page. */
let cache: Dataset | undefined;

/** Loads, validates and caches the dataset. Does not throw on rule errors: callers decide. */
export function loadDataset(): Dataset {
  if (cache) return cache;
  const taxonomy = loadTaxonomy();
  const geo = loadConcelhos();
  const date = today();
  const result = validateDataset({
    resources: readDir('resources'),
    benefits: readDir('benefits'),
    documents: readDir('documents'),
    taxonomy,
    concelhos: geo.concelhos,
    today: date,
  });
  cache = { ...result, taxonomy, geo, today: date };
  return cache;
}

/** For pages: the validated dataset. Throws if the data has errors (fails the build). */
export function getData(): Dataset {
  const data = loadDataset();
  if (data.errors.length) {
    throw new Error(`Invalid data (${data.errors.length}):\n- ${data.errors.join('\n- ')}`);
  }
  return data;
}

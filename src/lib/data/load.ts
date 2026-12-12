/**
 * Loads and validates everything under data/ (build time only, never shipped).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parse } from 'yaml';
import { concelhos as concelhosSchema, taxonomy as taxonomySchema } from './schema.ts';
import { validateDataset, type DatasetResult, type RawFile } from './validate.ts';

const DATA_DIR = 'data';

function readYaml(path: string): unknown {
  return parse(readFileSync(path, 'utf8'));
}

function readDir(dir: string): RawFile[] {
  const full = join(DATA_DIR, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full)
    .filter((f) => /\.ya?ml$/.test(f))
    .sort()
    .map((f) => ({
      file: `${DATA_DIR}/${dir}/${f}`,
      expectedId: basename(f).replace(/\.ya?ml$/, ''),
      data: readYaml(join(full, f)),
    }));
}

/** Today's date in Lisbon, or BUILD_DATE (YYYY-MM-DD) when set, for reproducible builds. */
export function today(): string {
  if (process.env.BUILD_DATE) return process.env.BUILD_DATE;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date());
}

export function loadTaxonomy() {
  return taxonomySchema.parse(readYaml(join(DATA_DIR, 'taxonomy.yaml')));
}

export function loadConcelhos() {
  const raw = JSON.parse(readFileSync(join(DATA_DIR, 'geo', 'concelhos.json'), 'utf8'));
  return concelhosSchema.parse(raw);
}

export type Dataset = DatasetResult & {
  taxonomy: ReturnType<typeof loadTaxonomy>;
  geo: ReturnType<typeof loadConcelhos>;
  today: string;
};

let cache: Dataset | undefined;

/** Loads, validates and caches the dataset. Does not throw on rule errors: callers decide. */
export function loadDataset(): Dataset {
  if (cache) return cache;
  const taxonomy = loadTaxonomy();
  const geo = loadConcelhos();
  const docsPath = join(DATA_DIR, 'documents.yaml');
  const documents = existsSync(docsPath) ? ((readYaml(docsPath) as unknown[] | null) ?? []) : [];
  const date = today();
  const result = validateDataset({
    resources: readDir('resources'),
    benefits: readDir('benefits'),
    documents,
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

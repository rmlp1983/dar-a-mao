/**
 * Cross-file validation and publication rules (secções 6 e 8).
 *
 * Errors fail the build. Warnings go to the verification report.
 * Publication: only `verificado`, verified within the last 12 months. The same rules
 * apply to resources, benefits and documents.
 */
import type { z } from 'zod';
import {
  benefit as benefitSchema,
  document as documentSchema,
  resource as resourceSchema,
  type Benefit,
  type Concelho,
  type Document,
  type DocumentRef,
  type Resource,
  type Taxonomy,
} from './schema.ts';

/** One data file as read from disk, before validation. */
export interface RawFile {
  /** Path relative to the repository, for messages. */
  file: string;
  /** Expected id (the file name without extension). */
  expectedId: string;
  data: unknown;
}

/** Everything validateDataset needs: the raw files plus the reference data. */
export interface DatasetInput {
  resources: RawFile[];
  benefits: RawFile[];
  documents: RawFile[];
  taxonomy: Taxonomy;
  concelhos: Concelho[];
  /** ISO date used as "today" (injectable for tests). */
  today: string;
}

/** Validated records of each kind. */
interface Records {
  resources: Resource[];
  benefits: Benefit[];
  documents: Document[];
}

/** What validation returns: problems found and the records split by publication. */
export interface DatasetResult {
  errors: string[];
  warnings: string[];
  /** All valid records, whatever their status (for the report). */
  all: Records;
  /** Records that may be shown on the site. */
  published: Records;
}

export const MAX_AGE_DAYS = 365; // unpublished automatically after 12 months
export const STALE_DAYS = 183; // warning after 6 months
export const EMERGENCY_REVIEW_DAYS = 92; // national emergency lines: every 3 months

/** Whole days from one ISO date to another (negative if the second is earlier). */
export function daysBetween(fromIso: string, toIso: string): number {
  return Math.floor((Date.parse(toIso) - Date.parse(fromIso)) / 86_400_000);
}

/** Turns schema errors into readable lines: "file: field — message". */
function formatIssues(file: string, error: z.ZodError): string[] {
  return error.issues.map((i) => `${file}: ${i.path.join('.') || '(root)'} — ${i.message}`);
}

/** The fields every record kind shares for the verification rules. */
type Verified = Pick<Resource, 'id' | 'sources' | 'verification'> & { emergency?: boolean };

/**
 * Applies the shared verification rules to a record.
 * Returns whether the record may be published.
 */
function checkVerification(
  file: string,
  r: Verified,
  today: string,
  errors: string[],
  warnings: string[],
): boolean {
  const v = r.verification;
  if (v.status === 'por-verificar') {
    errors.push(
      `${file}: status "por-verificar" cannot be published. Verify it at the official source and set "verificado", or move it to data/_a-recolher/.`,
    );
    return false;
  }
  if (v.status !== 'verificado') return false; // desatualizado / arquivado: kept, not shown

  if (r.sources.length === 0) errors.push(`${file}: a verified record needs at least one source`);
  if (!v.verifiedAt) errors.push(`${file}: a verified record needs verification.verifiedAt`);
  if (!v.verifiedBy) errors.push(`${file}: a verified record needs verification.verifiedBy`);
  if (!v.method) errors.push(`${file}: a verified record needs verification.method`);
  if (!v.verifiedAt) return false;

  const age = daysBetween(v.verifiedAt, today);
  if (age < 0) {
    errors.push(`${file}: verification.verifiedAt (${v.verifiedAt}) is in the future`);
    return false;
  }
  for (const s of r.sources) {
    if (daysBetween(s.accessedAt, today) < 0) {
      errors.push(`${file}: source accessedAt (${s.accessedAt}) is in the future`);
    }
  }
  if (age > MAX_AGE_DAYS) {
    warnings.push(
      `${file}: not verified for ${age} days (> 12 months): unpublished automatically until re-verified`,
    );
    return false;
  }
  if (r.emergency && age > EMERGENCY_REVIEW_DAYS) {
    warnings.push(`${file}: emergency line last verified ${age} days ago (review every 3 months)`);
  } else if (age > STALE_DAYS) {
    warnings.push(`${file}: last verified ${age} days ago (> 6 months): shows an "old" notice`);
  }
  if (v.nextReviewBy && daysBetween(v.nextReviewBy, today) > 0) {
    warnings.push(`${file}: review was due on ${v.nextReviewBy}`);
  }
  return true;
}

/** Validates every record, checks cross-references, and decides what may be published. */
export function validateDataset(input: DatasetInput): DatasetResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const { taxonomy, concelhos, today } = input;

  // Lookups for the cross-file checks below.
  const categoryById = new Map(taxonomy.categories.map((c) => [c.id, c]));
  const audienceIds = new Set(taxonomy.audiences.map((a) => a.id));
  const concelhoCodes = new Set(concelhos.map((c) => c.code));

  // Ids are unique within each kind of record and must match the file name.
  const seen = new Map<string, string>();
  const checkId = (file: string, kind: string, id: string, expectedId: string) => {
    if (id !== expectedId)
      errors.push(`${file}: id "${id}" must match the file name "${expectedId}"`);
    const key = `${kind}/${id}`;
    const other = seen.get(key);
    if (other) errors.push(`${file}: duplicate id "${id}" (also in ${other})`);
    else seen.set(key, file);
  };

  /** Parses, checks ids and verification; returns [all valid, publishable]. */
  function parseAll<T extends Verified>(
    files: RawFile[],
    kind: string,
    schema: z.ZodType<T>,
    extra: (file: string, record: T) => void,
  ): [T[], T[]] {
    const all: T[] = [];
    const published: T[] = [];
    for (const raw of files) {
      const parsed = schema.safeParse(raw.data);
      if (!parsed.success) {
        errors.push(...formatIssues(raw.file, parsed.error));
        continue;
      }
      const record = parsed.data;
      all.push(record);
      checkId(raw.file, kind, record.id, raw.expectedId);
      extra(raw.file, record);
      if (checkVerification(raw.file, record, today, errors, warnings)) published.push(record);
    }
    return [all, published];
  }

  // Documents first: resources and benefits refer to them.
  const [allDocuments, publishedDocuments] = parseAll(
    input.documents,
    'document',
    documentSchema,
    () => {},
  );
  const documentIds = new Set(allDocuments.map((d) => d.id));

  /** Checks that categories, sub-topics, audiences and documents a record names all exist. */
  const checkRefs = (
    file: string,
    refs: {
      categories: string[];
      topics?: string[] | undefined;
      audiences?: string[] | undefined;
      docs?: DocumentRef[] | undefined;
    },
  ) => {
    for (const c of refs.categories) {
      const cat = categoryById.get(c);
      if (!cat) errors.push(`${file}: unknown category "${c}"`);
      else if (cat.quizOnly) errors.push(`${file}: category "${c}" cannot be assigned to records`);
    }
    for (const t of refs.topics ?? []) {
      const ok = refs.categories.some((c) =>
        categoryById.get(c)?.children.some((ch) => ch.id === t),
      );
      if (!ok) errors.push(`${file}: topic "${t}" is not a sub-category of its categories`);
    }
    for (const a of refs.audiences ?? []) {
      if (!audienceIds.has(a)) errors.push(`${file}: unknown audience "${a}"`);
    }
    for (const ref of refs.docs ?? []) {
      if (typeof ref !== 'string' && !documentIds.has(ref.doc)) {
        errors.push(`${file}: unknown document "${ref.doc}" (add data/documents/${ref.doc}.yaml)`);
      }
    }
  };

  // Resources: references, the address rule for protection services, and municipality codes.
  const [allResources, publishedResources] = parseAll(
    input.resources,
    'resource',
    resourceSchema,
    (file, r) => {
      checkRefs(file, {
        categories: r.categories,
        topics: r.topics,
        audiences: r.audiences,
        docs: r.requiredDocuments,
      });
      // Protection services (e.g. domestic violence) may expose a location people must not find.
      const sensitive = r.categories.some((c) => categoryById.get(c)?.sensitive);
      const withAddress = r.channels.some((ch) => ch.type === 'presencial');
      if (sensitive && withAddress && r.addressIsPublic !== true) {
        errors.push(
          `${file}: an address in a protection category is published only with addressIsPublic: true, ` +
            'when the official source publishes it (never for shelters, whose address is confidential)',
        );
      }
      for (const loc of r.locations ?? []) {
        if (!concelhoCodes.has(loc.concelho)) {
          errors.push(
            `${file}: unknown municipality code "${loc.concelho}" (use the CAOP DTMN code)`,
          );
        }
      }
    },
  );

  // Benefits may point to resources that help with the request: those must exist.
  const resourceIds = new Set(allResources.map((r) => r.id));
  const [allBenefits, publishedBenefits] = parseAll(
    input.benefits,
    'benefit',
    benefitSchema,
    (file, b) => {
      checkRefs(file, {
        categories: b.categories,
        audiences: b.audiences,
        docs: b.requiredDocuments,
      });
      for (const id of b.whereToGetHelp ?? []) {
        if (!resourceIds.has(id))
          errors.push(`${file}: unknown resource "${id}" in whereToGetHelp`);
      }
    },
  );

  return {
    errors,
    warnings,
    all: { resources: allResources, benefits: allBenefits, documents: allDocuments },
    published: {
      resources: publishedResources,
      benefits: publishedBenefits,
      documents: publishedDocuments,
    },
  };
}

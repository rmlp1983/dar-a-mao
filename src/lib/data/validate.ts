/**
 * Cross-file validation and publication rules (secções 6 e 8).
 *
 * Errors fail the build. Warnings go to the verification report.
 * Publication: only `verificado`, verified within the last 12 months.
 */
import type { z } from 'zod';
import {
  benefit as benefitSchema,
  document as documentSchema,
  resource as resourceSchema,
  type Benefit,
  type Concelho,
  type Document,
  type Resource,
  type Taxonomy,
} from './schema.ts';

export interface RawFile {
  /** Path relative to the repository, for messages. */
  file: string;
  /** Expected id (the file name without extension). */
  expectedId: string;
  data: unknown;
}

export interface DatasetInput {
  resources: RawFile[];
  benefits: RawFile[];
  documents: unknown[];
  taxonomy: Taxonomy;
  concelhos: Concelho[];
  /** ISO date used as "today" (injectable for tests). */
  today: string;
}

export interface DatasetResult {
  errors: string[];
  warnings: string[];
  /** All valid records, whatever their status (for the report). */
  all: { resources: Resource[]; benefits: Benefit[] };
  /** Records that may be shown on the site. */
  published: { resources: Resource[]; benefits: Benefit[] };
  documents: Document[];
}

export const MAX_AGE_DAYS = 365; // unpublished automatically after 12 months
export const STALE_DAYS = 183; // warning after 6 months
export const EMERGENCY_REVIEW_DAYS = 92; // national emergency lines: every 3 months

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.floor((Date.parse(toIso) - Date.parse(fromIso)) / 86_400_000);
}

function formatIssues(file: string, error: z.ZodError): string[] {
  return error.issues.map((i) => `${file}: ${i.path.join('.') || '(root)'} — ${i.message}`);
}

type Verified = Pick<Resource, 'id' | 'sources' | 'verification'> & { emergency?: boolean };

/**
 * Applies the shared verification rules to a resource or benefit.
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

export function validateDataset(input: DatasetInput): DatasetResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const { taxonomy, concelhos, today } = input;

  const categoryById = new Map(taxonomy.categories.map((c) => [c.id, c]));
  const audienceIds = new Set(taxonomy.audiences.map((a) => a.id));
  const concelhoCodes = new Set(concelhos.map((c) => c.code));

  // Documents
  const documents: Document[] = [];
  input.documents.forEach((d, i) => {
    const parsed = documentSchema.safeParse(d);
    if (parsed.success) documents.push(parsed.data);
    else errors.push(...formatIssues(`data/documents.yaml[${i}]`, parsed.error));
  });
  const documentIds = new Set<string>();
  for (const d of documents) {
    if (documentIds.has(d.id)) errors.push(`data/documents.yaml: duplicate id "${d.id}"`);
    documentIds.add(d.id);
  }

  const checkRefs = (
    file: string,
    refs: {
      categories: string[];
      topics?: string[] | undefined;
      audiences?: string[] | undefined;
      docs?: string[] | undefined;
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
    for (const doc of refs.docs ?? []) {
      if (!documentIds.has(doc)) errors.push(`${file}: unknown document "${doc}"`);
    }
  };

  const seen = new Map<string, string>();
  const checkId = (file: string, id: string, expectedId: string) => {
    if (id !== expectedId)
      errors.push(`${file}: id "${id}" must match the file name "${expectedId}"`);
    const other = seen.get(id);
    if (other) errors.push(`${file}: duplicate id "${id}" (also in ${other})`);
    else seen.set(id, file);
  };

  // Resources
  const allResources: Resource[] = [];
  const publishedResources: Resource[] = [];
  for (const raw of input.resources) {
    const parsed = resourceSchema.safeParse(raw.data);
    if (!parsed.success) {
      errors.push(...formatIssues(raw.file, parsed.error));
      continue;
    }
    const r = parsed.data;
    allResources.push(r);
    checkId(raw.file, r.id, raw.expectedId);
    checkRefs(raw.file, {
      categories: r.categories,
      topics: r.topics,
      audiences: r.audiences,
      docs: r.requiredDocuments,
    });
    for (const loc of r.locations ?? []) {
      if (!concelhoCodes.has(loc.concelho)) {
        errors.push(
          `${raw.file}: unknown municipality code "${loc.concelho}" (use the CAOP DTMN code)`,
        );
      }
    }
    if (checkVerification(raw.file, r, today, errors, warnings)) publishedResources.push(r);
  }

  // Benefits
  const allBenefits: Benefit[] = [];
  const publishedBenefits: Benefit[] = [];
  const resourceIds = new Set(allResources.map((r) => r.id));
  for (const raw of input.benefits) {
    const parsed = benefitSchema.safeParse(raw.data);
    if (!parsed.success) {
      errors.push(...formatIssues(raw.file, parsed.error));
      continue;
    }
    const b = parsed.data;
    allBenefits.push(b);
    checkId(raw.file, b.id, raw.expectedId);
    checkRefs(raw.file, { categories: b.categories, docs: b.requiredDocuments });
    for (const id of b.whereToGetHelp ?? []) {
      if (!resourceIds.has(id))
        errors.push(`${raw.file}: unknown resource "${id}" in whereToGetHelp`);
    }
    if (checkVerification(raw.file, b, today, errors, warnings)) publishedBenefits.push(b);
  }

  return {
    errors,
    warnings,
    all: { resources: allResources, benefits: allBenefits },
    published: { resources: publishedResources, benefits: publishedBenefits },
    documents,
  };
}

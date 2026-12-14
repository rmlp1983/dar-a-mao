/**
 * Build-time queries shared by the readable pages (F4–F6) and the search index.
 * Only published records are ever used.
 */
import type { Dataset } from './data/load';
import type { Category, Concelho, DocumentRef, Resource } from './data/schema';
import { paths } from './paths';
import { groupOf, type Group } from './results';
import type { IndexRow } from './site-search';

/** Needs that get their own page: every category except the quiz-only "outra" and emergencies. */
export function listedCategories(data: Dataset): Category[] {
  return data.taxonomy.categories.filter((c) => !c.quizOnly && c.id !== 'emergencia');
}

/** Finds a category by its stable id (e.g. "alimentacao"). */
export function categoryById(data: Dataset, id: string): Category | undefined {
  return data.taxonomy.categories.find((c) => c.id === id);
}

/** Page address of a resource: /recurso/<id>, or a neutral code in sensitive categories. */
export function resourcePath(data: Dataset, r: { id: string; categories: readonly string[] }) {
  return paths.resource(r, data.taxonomy.categories);
}

/** Page address of a benefit guide: /apoios/<id>, or a neutral code in sensitive categories. */
export function benefitPath(data: Dataset, b: { id: string; categories: readonly string[] }) {
  return paths.benefit(b, data.taxonomy.categories);
}

/** District, or island and autonomous region: "Porto", "Ilha do Pico, Açores". */
export function placeArea(c: Pick<Concelho, 'distrito' | 'region'>): string {
  if (c.region === 'acores') return `${c.distrito}, Açores`;
  if (c.region === 'madeira') return `${c.distrito}, Madeira`;
  return c.distrito;
}

/** Sorts records alphabetically by name, with Portuguese rules (accents, ç). */
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'pt');

/** Where a resource sits for a municipality (local, regional, national) or null. */
export function placeGroup(
  data: Dataset,
  r: Resource,
  place: Concelho,
): Exclude<Group, 'now'> | null {
  // Municipality code → municipality, to place district and regional resources (by district or NUTS III).
  const byCode = new Map(data.geo.concelhos.map((c) => [c.code, c]));
  return groupOf(
    { scope: r.scope, codes: (r.locations ?? []).map((l) => l.concelho) },
    place,
    byCode,
  );
}

/** Resources that serve a municipality specifically (not national ones), by name. */
export function servingPlace(data: Dataset, place: Concelho) {
  // Resources tied to this municipality, then those that cover its wider area.
  const local: Resource[] = [];
  const regional: Resource[] = [];
  for (const r of data.published.resources) {
    const g = placeGroup(data, r, place);
    if (g === 'local') local.push(r);
    else if (g === 'regional') regional.push(r);
  }
  return { local: local.sort(byName), regional: regional.sort(byName) };
}

/** [municipality, category] pairs with at least one local resource: /concelho/<m>/<c> pages. */
export function placeCategoryPairs(data: Dataset): { place: Concelho; category: Category }[] {
  const out: { place: Concelho; category: Category }[] = [];
  for (const place of data.geo.concelhos) {
    const { local } = servingPlace(data, place);
    for (const category of listedCategories(data)) {
      if (local.some((r) => r.categories.includes(category.id))) out.push({ place, category });
    }
  }
  return out;
}

/** National resources for a need, emergency lines first. */
export function nationalFor(data: Dataset, categoryId: string): Resource[] {
  return data.published.resources
    .filter((r) => r.scope === 'nacional' && r.categories.includes(categoryId))
    .sort((a, b) => Number(b.emergency) - Number(a.emergency) || byName(a, b));
}

/** Published benefit guides for a need, by name. */
export function benefitsFor(data: Dataset, categoryId: string) {
  return data.published.benefits.filter((b) => b.categories.includes(categoryId)).sort(byName);
}

/** One line of a "documents to bring" checklist. */
export interface DocItem {
  label: string;
  /** Link to the document page, only when that page is published. */
  href?: string | undefined;
  note?: string | undefined;
}

/** Turns required documents into checklist items (linked when the document page exists). */
export function documentItems(data: Dataset, refs: readonly DocumentRef[] = []): DocItem[] {
  return refs.map((ref) => {
    if (typeof ref === 'string') return { label: ref };
    // Any valid record gives the name; only a published one gets a link.
    const all = data.all.documents.find((d) => d.id === ref.doc);
    const published = data.published.documents.find((d) => d.id === ref.doc);
    return {
      label: all?.name ?? ref.doc,
      href: published ? paths.document(published) : undefined,
      note: ref.note,
    };
  });
}

/** Words that lead to a category page (name, synonyms, sub-categories). */
function categoryWords(c: Category): string {
  return [...c.synonyms, ...c.children.flatMap((ch) => [ch.name, ...ch.synonyms])].join(' ');
}

/**
 * The search index: the same files for everyone. Records inherit the words of their
 * categories, so a synonym typed by a person finds them too. "core" (/d/pesquisa.json, saved
 * on the first visit) has the pages, national services, benefits, documents and places;
 * "local" (/d/pesquisa-locais.json, fetched on the first search) has every other service.
 */
export function buildSearchIndex(
  data: Dataset,
  part: 'core' | 'local' | 'all' = 'all',
): IndexRow[] {
  // Category names and words for a record, so searching a synonym finds the record.
  const cats = (ids: readonly string[]) =>
    ids
      .map((id) => categoryById(data, id))
      .filter((c): c is Category => !!c)
      .map((c) => `${c.name} ${categoryWords(c)}`)
      .join(' ');
  // Names of the municipalities a resource serves, so searching "Gaia" finds it.
  const placeNames = (r: Resource) =>
    (r.locations ?? [])
      .map((l) => data.geo.concelhos.find((c) => c.code === l.concelho)?.name ?? '')
      .join(' ');

  // A service: its provider, categories and places are searchable words too.
  const resourceRow = (r: Resource): IndexRow => [
    'recurso',
    r.name,
    r.shortDescription,
    resourcePath(data, r),
    `${r.provider.name} ${cats(r.categories)} ${placeNames(r)}`,
  ];
  // The local part is only the services that are not national.
  if (part === 'local')
    return data.published.resources.filter((r) => r.scope !== 'nacional').map(resourceRow);

  // The emergency category has no page of its own: its words lead to /ajuda-urgente.
  const emergency = categoryById(data, 'emergencia');
  // Each row: [kind, title, description, link, extra words to match].
  const rows: IndexRow[] = [
    [
      'ajuda',
      'Ajuda urgente',
      'Linhas de emergência e de ajuda, 24 horas.',
      paths.urgent,
      emergency ? categoryWords(emergency) : '',
    ],
    ...listedCategories(data).map((c): IndexRow => [
      'ajuda',
      c.name,
      'Serviços e apoios para esta necessidade.',
      paths.category(c),
      categoryWords(c),
    ]),
    ...data.published.benefits.map((b): IndexRow => [
      'apoio',
      b.name,
      b.summary,
      benefitPath(data, b),
      cats(b.categories),
    ]),
    ...data.published.resources
      .filter((r) => part === 'all' || r.scope === 'nacional')
      .map(resourceRow),
    ...data.published.documents.map((d): IndexRow => [
      'documento',
      d.name,
      d.plainExplanation.length > 140
        ? `${d.plainExplanation.slice(0, 137).trimEnd()}…`
        : d.plainExplanation,
      paths.document(d),
      '',
    ]),
    ...data.geo.concelhos.map((c): IndexRow => [
      'concelho',
      c.name,
      placeArea(c),
      paths.place(c),
      c.distrito,
    ]),
  ];
  return rows;
}

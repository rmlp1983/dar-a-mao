/**
 * F2 — Questionnaire options, shared by the pages (build time) and the browser script.
 * Codes are neutral (ADR 002): ?c=a3&l=1317 says nothing to someone reading the history.
 */

/** "Prefiro não dizer / Não sei": national resources only. */
export const NO_PLACE = '0';

/** Question 4 (optional): only reorders and highlights, never hides help. */
export const SITUATIONS = [
  { id: 'criancas', label: 'Tenho crianças a cargo', audiences: ['criancas'] },
  { id: 'idosos', label: 'Tenho 65 anos ou mais', audiences: ['idosos'] },
  { id: 'deficiencia', label: 'Tenho deficiência', audiences: ['deficiencia'] },
  { id: 'sem-abrigo', label: 'Estou sem casa neste momento', audiences: ['sem-abrigo'] },
  { id: 'migrantes', label: 'Não tenho documentos portugueses', audiences: ['migrantes'] },
] as const;

interface Category {
  id: string;
  code: string;
  name: string;
  quizLabel?: string | undefined;
  sensitive?: boolean | undefined;
}

/** Question 2 options: every category except "emergência" (question 1 covers it). */
export function quizCategories<T extends Category>(categories: readonly T[]): T[] {
  return categories.filter((c) => c.id !== 'emergencia');
}

interface PlaceLike {
  code: string;
  name: string;
  distrito: string;
  region: string;
}

/** Municipalities grouped for a <select>: mainland by district, then the autonomous regions. */
export function placeGroups<T extends PlaceLike>(places: readonly T[]) {
  const label = (p: T) =>
    p.region === 'acores'
      ? 'Região Autónoma dos Açores'
      : p.region === 'madeira'
        ? 'Região Autónoma da Madeira'
        : `Distrito de ${p.distrito}`;
  const groups = new Map<string, T[]>();
  for (const p of places) groups.set(label(p), [...(groups.get(label(p)) ?? []), p]);
  const sortKey = (l: string) => (l.startsWith('Distrito') ? `0${l}` : `1${l}`);
  return [...groups.entries()]
    .sort(([a], [b]) => sortKey(a).localeCompare(sortKey(b), 'pt'))
    .map(([group, items]) => ({
      group,
      items: items.sort((a, b) => a.name.localeCompare(b.name, 'pt')),
    }));
}

/** Option label that tells apart municipalities with the same name (Lagoa, Calheta). */
export function placeLabel<T extends PlaceLike>(p: T, all: readonly T[]): string {
  const twins = all.filter((x) => x.name === p.name).length > 1;
  return twins ? `${p.name} (${p.distrito})` : p.name;
}

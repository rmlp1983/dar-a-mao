#!/usr/bin/env node
/**
 * Weekly review list (phase 8): which records must be checked again, and when.
 * Prints Markdown for the weekly issue; never fails on due reviews (they are work, not errors).
 * Exit code 1 only when the data itself is invalid (same rules as the build).
 *
 *   node scripts/review-due.mjs [--within=30]
 */
import { loadDataset, RECORDS_DIR } from '../src/lib/data/load.ts';
import { EMERGENCY_REVIEW_DAYS, MAX_AGE_DAYS, STALE_DAYS } from '../src/lib/data/validate.ts';

// How many days ahead count as "due soon" (default 30).
const within = Number(process.argv.find((a) => a.startsWith('--within='))?.split('=')[1] ?? 30);
const d = loadDataset();
/** One day in milliseconds. */
const DAY = 86_400_000;
/** Whole days between two ISO dates. */
const days = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);
/** An ISO date plus n days. */
const addDays = (iso, n) => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);

/** Record folders and their label in the report. */
const KINDS = [
  ['resources', 'Recurso'],
  ['benefits', 'Apoio'],
  ['documents', 'Documento'],
];

/** The date by which a verified record must be checked again, and why. */
function dueDate(r) {
  const v = r.verification;
  const limits = [[addDays(v.verifiedAt, MAX_AGE_DAYS), 'sai do site aos 12 meses']];
  limits.push(
    r.emergency
      ? [addDays(v.verifiedAt, EMERGENCY_REVIEW_DAYS), 'linha de emergência: rever a cada 3 meses']
      : [addDays(v.verifiedAt, STALE_DAYS), 'aviso "informação antiga" aos 6 meses'],
  );
  if (v.nextReviewBy) limits.push([v.nextReviewBy, 'data de revisão marcada no registo']);
  return limits.sort(([a], [b]) => a.localeCompare(b))[0];
}

// Report rows: overdue reviews, reviews due soon, and records still pending verification.
const overdue = [];
const soon = [];
const pending = [];
for (const [dir, label] of KINDS) {
  for (const r of d.all[dir] ?? []) {
    const file = `${RECORDS_DIR}/${dir}/${r.id}.yaml`;
    const v = r.verification;
    if (v.status === 'por-verificar' || v.status === 'desatualizado') {
      pending.push(`| ${label} | \`${file}\` | ${v.status} |`);
      continue;
    }
    if (v.status !== 'verificado' || !v.verifiedAt) continue;
    const [date, why] = dueDate(r);
    const left = days(d.today, date);
    const row = `| ${label} | \`${file}\` | ${v.verifiedAt} | ${date} | ${why} |`;
    if (left < 0) overdue.push([date, row]);
    else if (left <= within) soon.push([date, row]);
  }
}
/** Rows sorted by their due date. */
const sorted = (rows) => rows.sort(([a], [b]) => a.localeCompare(b)).map(([, row]) => row);
/** Header of the review tables. */
const HEAD = ['| Tipo | Ficheiro | Verificado em | Rever até | Porquê |', '|---|---|---|---|---|'];

// The report, in Markdown.
const out = [`## Revisões de dados (${d.today})`, ''];
out.push(`### Vencidas (${overdue.length})`, '');
out.push(...(overdue.length ? [...HEAD, ...sorted(overdue)] : ['Nenhuma.']), '');
out.push(`### A vencer nos próximos ${within} dias (${soon.length})`, '');
out.push(...(soon.length ? [...HEAD, ...sorted(soon)] : ['Nenhuma.']), '');
out.push(`### Por verificar ou desatualizados (${pending.length})`, '');
out.push(
  ...(pending.length ? ['| Tipo | Ficheiro | Estado |', '|---|---|---|', ...pending] : ['Nenhum.']),
  '',
);
if (d.errors.length) {
  out.push(`### Erros nos dados (${d.errors.length})`, '', ...d.errors.map((e) => `- ${e}`), '');
}
out.push(
  'Como rever: [`CONTRIBUTING-conteudos.md`](../blob/main/CONTRIBUTING-conteudos.md), secção "Rever um registo".',
);
console.log(out.join('\n'));
// Machine-readable totals for the workflow (stderr keeps stdout clean Markdown).
console.error(
  JSON.stringify({ overdue: overdue.length, soon: soon.length, errors: d.errors.length }),
);
process.exit(d.errors.length ? 1 : 0);

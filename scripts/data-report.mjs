#!/usr/bin/env node
/**
 * Verification report (secção 8): validates data/ and prints a Markdown report.
 * Exit code 1 when there are errors (same rules as the build).
 *
 *   npm run data:report                 → print to the terminal
 *   npm run data:report >> "$GITHUB_STEP_SUMMARY"   (CI)
 */
import { loadDataset } from '../src/lib/data/load.ts';

// The dataset, validated with the same rules as the build.
const d = loadDataset();
/** How many records in a list have a status. */
const count = (list, status) => list.filter((r) => r.verification.status === status).length;
/** The statuses, in the column order of the table. */
const statuses = ['verificado', 'por-verificar', 'desatualizado', 'arquivado'];

// The report, line by line, in Markdown.
const lines = [
  `# Relatório de verificação de dados — ${d.today}`,
  '',
  `Geografia: ${d.geo.concelhos.length} concelhos (${d.geo.version}, acedido em ${d.geo.accessedAt}).`,
  `Taxonomia: ${d.taxonomy.categories.length} categorias, ${d.taxonomy.audiences.length} públicos.`,
  '',
  '| | ' + statuses.join(' | ') + ' | publicados |',
  '|---|' + statuses.map(() => '---|').join('') + '---|',
  `| Recursos | ${statuses.map((s) => count(d.all.resources, s)).join(' | ')} | ${d.published.resources.length} |`,
  `| Apoios | ${statuses.map((s) => count(d.all.benefits, s)).join(' | ')} | ${d.published.benefits.length} |`,
  `| Documentos | ${statuses.map((s) => count(d.all.documents, s)).join(' | ')} | ${d.published.documents.length} |`,
  '',
];

// Share of verified resources checked in the last 6 months (183 days).
const verified = d.all.resources.filter((r) => r.verification.status === 'verificado');
const fresh = verified.filter(
  (r) => Date.parse(d.today) - Date.parse(r.verification.verifiedAt) < 183 * 86_400_000,
);
if (verified.length) {
  lines.push(
    `Recursos verificados há menos de 6 meses: ${Math.round((100 * fresh.length) / verified.length)} % (meta ≥ 95 %).`,
    '',
  );
}

lines.push(
  `## Erros (${d.errors.length})`,
  '',
  ...(d.errors.length ? d.errors.map((e) => `- ${e}`) : ['Nenhum.']),
  '',
);
lines.push(
  `## Avisos (${d.warnings.length})`,
  '',
  ...(d.warnings.length ? d.warnings.map((w) => `- ${w}`) : ['Nenhum.']),
  '',
);

console.log(lines.join('\n'));
process.exit(d.errors.length ? 1 : 0);

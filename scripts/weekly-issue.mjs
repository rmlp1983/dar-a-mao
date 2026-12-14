#!/usr/bin/env node
/**
 * Weekly workflow, last step: keeps one open issue (label "manutencao") with the broken links
 * and the data reviews that are due. Updates it each week, and closes it when nothing is left.
 * Calls the gh CLI without a shell, so text from the data or the link report is never executed.
 *
 * Inputs: reviews.md and reviews.json (scripts/review-due.mjs), links.md (lychee),
 * env LINKS_EXIT (lychee: 0 = all fine) and REVIEWS_EXIT (1 = invalid data).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

/** Label of the weekly maintenance issue. */
const LABEL = 'manutencao';
const MAX_BODY = 60_000; // GitHub limit is 65,536 characters
/** Runs the gh CLI with arguments (no shell) and returns its output. */
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' }).trim();
/** A file's text, or empty when the file is missing. */
const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8').trim() : '');

// Results of the earlier workflow steps.
const totals = JSON.parse(read('reviews.json') || '{"overdue":0,"soon":0,"errors":0}');
const linksBroken = process.env.LINKS_EXIT !== '0';
const dataInvalid = process.env.REVIEWS_EXIT === '1';
// Today's date in Lisbon (YYYY-MM-DD) and a link to this workflow run.
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date());
const run = `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`;

// Anything to do: due reviews, data errors or broken links.
const work = totals.overdue + totals.soon + totals.errors > 0 || linksBroken || dataInvalid;

// The issue text, in Portuguese (the maintainers read it).
let body = [
  `Verificação automática de ${today} ([execução](${run})).`,
  '',
  'Esta issue é atualizada todas as segundas-feiras e fecha sozinha quando não houver nada a fazer.',
  'Não escrevas aqui dados pessoais: esta página é pública.',
  '',
  read('reviews.md'),
  '',
  '## Ligações',
  '',
  linksBroken
    ? [
        'Ligações que falharam. Confirma no browser antes de mudar o registo: às vezes o site só esteve em baixo.',
        '',
        read('links.md'),
      ].join('\n')
    : 'Nenhuma ligação partida.',
].join('\n');
if (body.length > MAX_BODY) {
  body = `${body.slice(0, MAX_BODY)}\n\n…(cortado: ver o resumo completo na [execução](${run}))`;
}
writeFileSync('weekly-issue.md', body);

// The open weekly issue, if there is one.
const open = JSON.parse(
  gh('issue', 'list', '--label', LABEL, '--state', 'open', '--json', 'number', '--limit', '1'),
)[0];

// Work to do: update the open issue, or open a new one.
if (work) {
  gh(
    'label',
    'create',
    LABEL,
    '--color',
    'FBCA04',
    '--description',
    'Verificação semanal',
    '--force',
  );
  if (open) {
    gh('issue', 'edit', String(open.number), '--body-file', 'weekly-issue.md');
    gh('issue', 'comment', String(open.number), '--body', `Atualizada em ${today}.`);
    console.log(`Updated issue #${open.number}`);
  } else {
    const url = gh(
      'issue',
      'create',
      '--title',
      'Verificação semanal: ligações e revisões',
      '--label',
      LABEL,
      '--body-file',
      'weekly-issue.md',
    );
    console.log(`Opened ${url}`);
  }
} else if (open) {
  // Nothing to do: close the open issue.
  gh('issue', 'comment', String(open.number), '--body', `Nada pendente em ${today}. A fechar.`);
  gh('issue', 'close', String(open.number));
  console.log(`Closed issue #${open.number}`);
} else {
  console.log('Nothing to do.');
}

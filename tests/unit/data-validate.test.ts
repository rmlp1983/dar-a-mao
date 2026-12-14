/** Data validation (src/lib/data/validate.ts): the rules that decide what can be published. */
import { describe, expect, it } from 'vitest';
import { loadConcelhos, loadTaxonomy } from '../../src/lib/data/load';
import { phoneNumber, time } from '../../src/lib/data/schema';
import { validateDataset, type RawFile } from '../../src/lib/data/validate';

// The real taxonomy and municipalities, so the rules are tested against the real reference data.
const taxonomy = loadTaxonomy();
const concelhos = loadConcelhos().concelhos;
/** A fixed "today", so date rules (stale, expired) give the same result every day. */
const TODAY = '2026-12-12';

/** A minimal valid, verified national resource. */
function resource(overrides: Record<string, unknown> = {}) {
  return {
    id: 'linha-teste',
    name: 'Linha de teste',
    shortDescription: 'Uma linha usada apenas nos testes.',
    provider: { name: 'Entidade', type: 'publico' },
    categories: ['saude'],
    scope: 'nacional',
    channels: [{ type: 'phone', number: '144', free: true, hours: '24h' }],
    cost: 'gratuito',
    emergency: false,
    available24h: true,
    sources: [
      { url: 'https://www.gov.pt/linhas-uteis', title: 'Linhas úteis', accessedAt: '2026-12-01' },
    ],
    verification: {
      status: 'verificado',
      verifiedAt: '2026-12-01',
      verifiedBy: 'curador',
      method: 'site-oficial',
    },
    ...overrides,
  };
}

/** Validates resources as if they were files in data/resources/. */
function run(resources: unknown[], today = TODAY) {
  const files: RawFile[] = resources.map((data, i) => ({
    file: `data/resources/r${i}.yaml`,
    expectedId: (data as { id: string }).id,
    data,
  }));
  return validateDataset({
    resources: files,
    benefits: [],
    documents: [],
    taxonomy,
    concelhos,
    today,
  });
}

describe('reference data', () => {
  it('has the 308 municipalities with unique codes and slugs', () => {
    expect(concelhos).toHaveLength(308);
    expect(new Set(concelhos.map((c) => c.code)).size).toBe(308);
    expect(new Set(concelhos.map((c) => c.slug)).size).toBe(308);
    expect(concelhos.find((c) => c.code === '1317')?.name).toBe('Vila Nova de Gaia');
  });

  it('marks the violence category as sensitive with a neutral slug', () => {
    const cat = taxonomy.categories.find((c) => c.id === 'protecao')!;
    expect(cat.sensitive).toBe(true);
    expect(cat.slug).not.toMatch(/viol/);
  });
});

describe('phone numbers', () => {
  it.each([
    '112',
    '144',
    '116006',
    '116111',
    '1411',
    '3060',
    '800202148',
    '808242424',
    '213544545',
    '912802669',
  ])('accepts %s', (n) => expect(phoneNumber.safeParse(n).success).toBe(true));
  it.each(['800 202 148', '12345', '1234567890', '600123456', '+351912802669', '116'])(
    'rejects %s',
    (n) => expect(phoneNumber.safeParse(n).success).toBe(false),
  );
});

describe('opening times', () => {
  it.each(['00:00', '09:30', '19:59', '23:59', '24:00'])('accepts %s', (t) =>
    expect(time.safeParse(t).success).toBe(true),
  );
  it.each(['24:01', '24:30', '25:00', '9:30', '09:60', '0930'])('rejects %s', (t) =>
    expect(time.safeParse(t).success).toBe(false),
  );
});

describe('validateDataset', () => {
  it('publishes a valid verified resource', () => {
    const r = run([resource()]);
    expect(r.errors).toEqual([]);
    expect(r.published.resources).toHaveLength(1);
  });

  it('fails on status por-verificar', () => {
    const r = run([resource({ verification: { status: 'por-verificar' } })]);
    expect(r.errors.join()).toMatch(/por-verificar/);
    expect(r.published.resources).toHaveLength(0);
  });

  it('fails on a verified resource without sources or verifiedAt', () => {
    const r = run([resource({ sources: [], verification: { status: 'verificado' } })]);
    expect(r.errors.join('\n')).toMatch(/at least one source/);
    expect(r.errors.join('\n')).toMatch(/verifiedAt/);
  });

  it('fails on http URLs', () => {
    const r = run([
      resource({
        sources: [{ url: 'http://example.pt', title: 'Fonte', accessedAt: '2026-12-01' }],
      }),
    ]);
    expect(r.errors.join()).toMatch(/https/);
  });

  it('fails on invalid phone numbers', () => {
    const r = run([
      resource({ channels: [{ type: 'phone', number: '800 202 148', free: true, hours: '24h' }] }),
    ]);
    expect(r.errors.join()).toMatch(/digits only/);
  });

  it('fails on unknown categories, audiences and municipalities', () => {
    const r = run([
      resource({
        categories: ['inventada'],
        audiences: ['ninguem'],
        scope: 'concelhio',
        locations: [{ concelho: '9999' }],
      }),
    ]);
    const all = r.errors.join('\n');
    expect(all).toMatch(/unknown category "inventada"/);
    expect(all).toMatch(/unknown audience "ninguem"/);
    expect(all).toMatch(/unknown municipality code "9999"/);
  });

  it('fails on duplicate ids and ids that do not match the file name', () => {
    const files: RawFile[] = [
      { file: 'data/resources/a.yaml', expectedId: 'linha-teste', data: resource() },
      { file: 'data/resources/b.yaml', expectedId: 'outro-nome', data: resource() },
    ];
    const r = validateDataset({
      resources: files,
      benefits: [],
      documents: [],
      taxonomy,
      concelhos,
      today: TODAY,
    });
    expect(r.errors.join('\n')).toMatch(/duplicate id/);
    expect(r.errors.join('\n')).toMatch(/must match the file name/);
  });

  it('requires locations for local resources', () => {
    const r = run([resource({ scope: 'concelhio' })]);
    expect(r.errors.join()).toMatch(/needs locations/);
  });

  it('does not allow the quiz-only "outra" category on records', () => {
    expect(run([resource({ categories: ['outra'] })]).errors.join()).toMatch(/cannot be assigned/);
  });

  it('refuses an address in a protection category unless the source publishes it', () => {
    const office = {
      type: 'presencial',
      address: 'Rua de Teste, 1',
      postalCode: '1000-001',
      hours: 'desconhecido',
      requiresAppointment: 'desconhecido',
    };
    const protection = {
      categories: ['protecao'],
      channels: [{ type: 'phone', number: '144', free: true, hours: '24h' }, office],
    };
    expect(run([resource(protection)]).errors.join()).toMatch(/addressIsPublic/);
    expect(run([resource({ ...protection, addressIsPublic: true })]).errors).toEqual([]);
    // Phone-only protection lines and addresses in other categories are unaffected.
    expect(run([resource({ categories: ['protecao'] })]).errors).toEqual([]);
    expect(run([resource({ channels: [office] })]).errors).toEqual([]);
  });

  it('warns after 6 months and still publishes', () => {
    const r = run([resource()], '2027-07-01');
    expect(r.warnings.join()).toMatch(/> 6 months/);
    expect(r.published.resources).toHaveLength(1);
  });

  it('warns about emergency lines after 3 months', () => {
    const r = run([resource({ emergency: true })], '2027-03-15');
    expect(r.warnings.join()).toMatch(/every 3 months/);
  });

  it('unpublishes automatically after 12 months', () => {
    const r = run([resource()], '2027-12-15');
    expect(r.errors).toEqual([]);
    expect(r.published.resources).toHaveLength(0);
    expect(r.warnings.join()).toMatch(/unpublished automatically/);
  });

  it('keeps desatualizado and arquivado records out of the site without failing', () => {
    const r = run([
      resource({ id: 'a', verification: { status: 'desatualizado' } }),
      resource({ id: 'b', verification: { status: 'arquivado' } }),
    ]);
    expect(r.errors).toEqual([]);
    expect(r.published.resources).toHaveLength(0);
  });

  it('rejects verification dates in the future', () => {
    const r = run([
      resource({ verification: { ...resource().verification, verifiedAt: '2027-01-01' } }),
    ]);
    expect(r.errors.join()).toMatch(/in the future/);
  });

  it('rejects unknown fields (typos)', () => {
    expect(run([resource({ telefone: '144' })]).errors.join()).toMatch(/telefone|Unrecognized/i);
  });
});

it('rejects unknown keys inside channels (e.g. an unquoted comma in a YAML flow map)', () => {
  const files: RawFile[] = [
    {
      file: 'data/resources/x.yaml',
      expectedId: 'linha-teste',
      data: resource({
        channels: [
          { type: 'email', address: 'a@b.pt', note: 'Para questões', 'pedidos de apoio.': null },
        ],
      }),
    },
  ];
  const r = validateDataset({
    resources: files,
    benefits: [],
    documents: [],
    taxonomy,
    concelhos,
    today: TODAY,
  });
  expect(r.errors.join()).toMatch(/pedidos de apoio|Unrecognized/i);
});

describe('documents and benefits', () => {
  const verification = resource().verification;
  const sources = resource().sources;
  const doc = (overrides: Record<string, unknown> = {}) => ({
    id: 'cartao-teste',
    name: 'Cartão de teste',
    plainExplanation: 'Um documento usado apenas nos testes.',
    sources,
    verification,
    ...overrides,
  });
  const benefit = (overrides: Record<string, unknown> = {}) => ({
    id: 'apoio-teste',
    name: 'Apoio de teste',
    summary: 'Um apoio usado apenas nos testes.',
    whoCanApply: ['Quem precisar.'],
    whatYouGet: 'Uma ajuda mensal em dinheiro.',
    requiredDocuments: [{ doc: 'cartao-teste' }, 'Recibos dos últimos 3 meses'],
    howToApply: [{ title: 'Pedir online' }],
    categories: ['dinheiro'],
    sources,
    verification,
    ...overrides,
  });
  const runAll = (docs: unknown[], benefits: unknown[], resources: unknown[] = []) =>
    validateDataset({
      resources: resources.map((data) => ({
        file: 'data/resources/r.yaml',
        expectedId: (data as { id: string }).id,
        data,
      })),
      benefits: benefits.map((data) => ({
        file: 'data/benefits/b.yaml',
        expectedId: (data as { id: string }).id,
        data,
      })),
      documents: docs.map((data) => ({
        file: 'data/documents/d.yaml',
        expectedId: (data as { id: string }).id,
        data,
      })),
      taxonomy,
      concelhos,
      today: TODAY,
    });

  it('publishes verified documents and benefits that refer to them', () => {
    const r = runAll([doc()], [benefit()]);
    expect(r.errors).toEqual([]);
    expect(r.published.documents).toHaveLength(1);
    expect(r.published.benefits).toHaveLength(1);
    expect(r.published.benefits[0]!.automatic).toBe(false);
  });

  it('applies the same publication rules to documents', () => {
    const r = runAll([doc({ verification: { status: 'por-verificar' } })], []);
    expect(r.errors.join()).toMatch(/por-verificar/);
    expect(r.published.documents).toHaveLength(0);
  });

  it('fails on references to documents that do not exist', () => {
    const r = runAll([], [benefit()]);
    expect(r.errors.join()).toMatch(/unknown document "cartao-teste"/);
  });

  it('fails on unknown audiences and help resources in benefits', () => {
    const r = runAll([doc()], [benefit({ audiences: ['ninguem'], whereToGetHelp: ['nada'] })]);
    expect(r.errors.join('\n')).toMatch(/unknown audience "ninguem"/);
    expect(r.errors.join('\n')).toMatch(/unknown resource "nada"/);
  });

  it('allows the same id in different kinds of records', () => {
    const r = runAll([doc({ id: 'linha-teste' })], [], [resource()]);
    expect(r.errors).toEqual([]);
  });
});

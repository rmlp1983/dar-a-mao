#!/usr/bin/env node
/**
 * Creates a collection file (ficheiro de recolha) for a municipality in data/_a-recolher/.
 * Files there are drafts: never validated as publishable, never published.
 *
 *   node scripts/new-collection-file.mjs vila-nova-de-gaia
 *   node scripts/new-collection-file.mjs --nuts3 "Área Metropolitana do Porto"
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

// All municipalities, and the ones asked for (by slug, or every one in a NUTS III region).
const { concelhos } = JSON.parse(readFileSync('data/geo/concelhos.json', 'utf8'));
const args = process.argv.slice(2);
const targets =
  args[0] === '--nuts3'
    ? concelhos.filter((c) => c.nuts3 === args[1])
    : concelhos.filter((c) => args.includes(c.slug));
if (!targets.length) {
  console.error(
    'No municipality found. Use a slug from data/geo/concelhos.json or --nuts3 "<name>".',
  );
  process.exit(1);
}

/** Resource types to collect (secção 9.2), with suggested categories. */
const TYPES = [
  ['Atendimento social da Câmara Municipal', ['dinheiro', 'habitacao'], 'autarquia'],
  ['Atendimento social das Juntas de Freguesia (uma entrada por junta)', ['dinheiro'], 'autarquia'],
  ['Fundo de emergência social municipal', ['dinheiro'], 'autarquia'],
  ['Habitação municipal / apoio à renda da Câmara', ['habitacao'], 'autarquia'],
  ['Cantinas sociais e refeições', ['alimentacao'], 'ipss'],
  ['Banco Alimentar Contra a Fome (entidades parceiras locais)', ['alimentacao'], 'ipss'],
  ['Mercearias e lojas sociais', ['alimentacao'], 'ipss'],
  ['Cruz Vermelha Portuguesa — delegação local', ['alimentacao', 'saude'], 'ong'],
  ['Santa Casa da Misericórdia', ['idosos', 'alimentacao'], 'misericordia'],
  ['IPSS com apoio social, centros de dia e apoio domiciliário', ['idosos', 'familia'], 'ipss'],
  ['CLDS — Contrato Local de Desenvolvimento Social', ['trabalho', 'familia'], 'outro'],
  ['Equipas de rua e respostas para pessoas em situação de sem-abrigo', ['habitacao'], 'ipss'],
  ['Alojamento de emergência e centros de acolhimento', ['habitacao'], 'ipss'],
  [
    'Gabinetes de apoio à vítima e estruturas de atendimento (violência doméstica)',
    ['protecao'],
    'ong',
  ],
  ['CPCJ — Comissão de Proteção de Crianças e Jovens', ['protecao', 'familia'], 'publico'],
  ['Centros de saúde (USF/UCSP) e respostas de saúde mental', ['saude'], 'publico'],
  ['Serviço local da Segurança Social', ['dinheiro'], 'publico'],
  ['Serviço / centro de emprego do IEFP', ['trabalho'], 'publico'],
  ['Apoio a migrantes (CLAIM ou equivalente)', ['migrantes'], 'outro'],
];

/** Today's date, written in the file header. */
const today = new Date().toISOString().slice(0, 10);

/** The text of a collection file for one municipality: one empty block per resource type. */
function file(c) {
  const blocks = TYPES.map(
    ([title, categories, providerType]) => `
  # ── ${title}
  - id: ''                      # slug único, ex.: ${c.slug}-cantina-social-x
    name: ''
    shortDescription: ''        # 1 frase, até 140 caracteres, linguagem simples
    provider: { name: '', type: ${providerType}, url: '' }
    categories: [${categories.join(', ')}]
    scope: concelhio
    locations: [{ concelho: '${c.code}' }]
    channels:
      # - { type: phone, number: '', free: desconhecido, hours: desconhecido }
      # - type: presencial
      #   address: ''
      #   postalCode: ''        # NNNN-NNN
      #   hours: desconhecido
      #   requiresAppointment: desconhecido
    cost: desconhecido
    emergency: false
    available24h: false
    sources: []                 # [{ url: 'https://…', title: '', accessedAt: 'AAAA-MM-DD' }]
    verification: { status: por-verificar }
    notes: ''`,
  ).join('\n');

  return `# Ficheiro de recolha — ${c.name} (${c.distrito}), código CAOP ${c.code}
# Criado em ${today}. Rascunho: NÃO é publicado.
#
# Como usar (ver CONTRIBUTING-conteudos.md):
# 1. Preenche um bloco por serviço. Usa apenas fontes oficiais (site da câmara, da entidade,
#    Rede Social/CLAS). Nunca inventes telefones, moradas ou horários.
# 2. Quando um recurso estiver confirmado (site oficial ou telefonema), copia-o para
#    data/resources/<id>.yaml, preenche sources e verification (verificado, data, pseudónimo,
#    método) e abre um pull request. O build recusa recursos sem fonte ou por verificar.
# 3. Se um tipo não existir neste concelho, apaga o bloco ou escreve isso em notes.

concelho: { code: '${c.code}', slug: ${c.slug}, name: ${c.name} }
recursos:
${blocks}
`;
}

// Write one file per municipality, never overwriting a file someone is filling in.
mkdirSync('data/_a-recolher', { recursive: true });
for (const c of targets) {
  const path = `data/_a-recolher/${c.slug}.yaml`;
  if (existsSync(path)) {
    console.log(`skip ${path} (already exists)`);
    continue;
  }
  writeFileSync(path, file(c));
  console.log(`✓ ${path}`);
}

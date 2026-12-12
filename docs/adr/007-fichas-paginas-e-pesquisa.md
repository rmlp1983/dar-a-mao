# ADR 007 — Fichas, páginas legíveis, apoios e pesquisa (Fase 4: F4, F5, F6)

Estado: aceite · 2026-12-12

## Decisões

1. **Ficha de recurso `/recurso/<id>`**: todos os campos, canais com horário completo,
   "Abrir no mapa" (OpenStreetMap e `geo:`, só ligações, nunca mapas embebidos),
   checklist de documentos (não é guardada), fonte e data, "Reportar erro" (email ou GitHub) e
   schema.org `Service` em JSON-LD. Um bloco `application/ld+json` não é executado, por isso a
   CSP continua sem `unsafe-inline`; `<` é escapado.
2. **Caminho neutro para registos sensíveis**: os recursos e apoios de uma categoria sensível
   ficam em `/recurso/c-<8 hex>`, um hash SHA-256 do id. O id não aparece no histórico nem num
   link partilhado. O título e a pré-visualização são neutros ("Guia Útil — Contactos").
3. **Páginas legíveis**: `/ajuda/<slug>` (a emergência vai para `/ajuda-urgente`),
   `/concelhos`, `/concelho/<slug>` (308) e `/concelho/<slug>/<necessidade>`. Esta última
   só existe quando há pelo menos um serviço local. Um concelho sem serviços locais diz isso
   claramente e fica `noindex`, para não encher os motores de busca de páginas vazias.
   As páginas `/r/<l>/<c>` (fluxo sem JS) continuam `noindex` e sem canonical.
4. **Navegação**: uma linha de ligações por baixo do cabeçalho fixo (nunca dentro dele) e
   breadcrumbs "Estás aqui".
5. **Pesquisa própria no dispositivo** (`/pesquisa`, índice `/d/pesquisa.json`, igual para
   todos). Sem dependência nova: o Pagefind obrigaria a `wasm-unsafe-eval` na CSP.
   Tolera acentos e erros pequenos, e usa os sinónimos da taxonomia (os registos herdam as
   palavras da sua categoria). O campo não tem `name` e o formulário não tem `action`, por isso
   o texto nunca vai para a URL nem para a rede. Sem JS, o formulário fica escondido e
   aparecem as ligações por necessidade.
6. **Apoios `/apoios/<id>`** com secções fixas: O que é, Quem pode pedir, O que recebes
   (sem valores exatos), Documentos, Como pedir, Prazos, Onde pedir ajuda, Fonte e o aviso
   padrão. Campos novos: `changeNotice` (mudança anunciada, por exemplo a PSU),
   `automatic` (apoios atribuídos sem pedido) e `audiences`.
7. **Documentos** (`data/documents/<id>.yaml`, um ficheiro por documento) passam a ter
   fontes e verificação obrigatórias, com as mesmas regras de publicação dos recursos.
   `requiredDocuments` aceita `{ doc: id }` (com ligação, quando a página está publicada) ou
   texto simples para pedidos pontuais.
8. **Testes com dados fictícios**: `tests/fixtures/data` (nomes "Exemplo", `example.org`).
   `npm run build:fixtures` gera `dist-fixtures/` com `DATA_DIR`, que o build recusa na
   Vercel. O Playwright serve os dois builds e corre `tests/fixtures/` sobre o segundo.

## Limites conhecidos

- A pesquisa carrega o índice completo, cerca de 8 KB gzip sem dados. Com milhares de
  recursos pode ser preciso dividir o índice por tipo.
- Os topónimos aparecem sem artigo ("em Porto"); a gramática dos nomes de concelho fica
  para a revisão de conteúdos (Fase 8).

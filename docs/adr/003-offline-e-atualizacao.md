# ADR 003 — Offline e atualização dos dados

- **Estado:** aceite
- **Data:** 2026-12-12

## Contexto

As pessoas podem ter pouca rede ou pouco saldo. Depois da primeira visita, o site tem de funcionar offline. Mas contactos desatualizados são perigosos: com rede, os dados de contacto não podem ficar desatualizados mais de 24 h.

## Decisão

- **Service worker próprio e mínimo** (objetivo < 3 KB comprimido), sem Workbox.
- Pré-cache em segundo plano, depois do carregamento: app shell, `/ajuda-urgente`, páginas de categoria, a página do concelho escolhido, os dados JSON e o índice de pesquisa.
- Estratégias:
  - HTML e dados: **stale-while-revalidate**. Mostra logo a cópia em cache e atualiza em segundo plano.
  - Ficheiros com hash (`/_astro/*`): cache-first (são imutáveis).
- **Versionamento dos dados**: o build gera `data-version.json` com a versão e a data. O SW compara-a e invalida a cache quando muda. Se a cópia em cache tiver mais de 24 h e houver rede, é pedida da rede antes de ser mostrada.
- Indicador discreto de modo offline com a data dos dados em cache.
- Instalável (manifest com nome e ícone neutros), sem pedidos de instalação intrusivos.
- A barra de emergência e `/ajuda-urgente` **nunca dependem do SW**: são HTML estático.

## Consequências

- O service worker tem testes E2E próprios (offline, atualização de versão).
- O pré-cache não conta para o orçamento de 150 KB da primeira visita, mas é medido e reportado.

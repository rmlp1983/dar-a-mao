# ADR 001 — Stack: Astro estático, TypeScript estrito, sem framework de UI

- **Estado:** aceite
- **Data:** 2026-12-12

## Contexto

O site tem de ser gratuito, ultrarrápido em telemóveis de gama baixa com 3G, funcionar sem JavaScript e offline, e ser mantido por uma equipa muito pequena. Os dados (recursos, apoios, documentos, geografia) vivem em ficheiros versionados no Git e têm de ser validados no build.

## Decisão

| Área               | Escolha                                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| Gerador            | **Astro 7**, `output: 'static'`                                                                            |
| Linguagem          | **TypeScript** em modo `strict`                                                                            |
| Validação de dados | Esquemas **Zod** e regras próprias em `src/lib/data`                                                       |
| Interatividade     | TypeScript puro, módulos pequenos por página. **Sem Preact/React.**                                        |
| CSS                | CSS próprio com design tokens (custom properties), ficheiros externos (`build.inlineStylesheets: 'never'`) |
| Pesquisa           | **Pagefind** (índice estático gerado no build, JS carregado só em `/pesquisa`)                             |
| PWA                | Service worker próprio e mínimo (ver ADR 003)                                                              |
| QR code            | Gerador pequeno, vendorizado e auditado, a correr no dispositivo                                           |
| Testes             | Vitest, Playwright, @axe-core/playwright, Lighthouse CI, lychee                                            |
| Qualidade          | ESLint, Prettier, `astro check`, Husky + lint-staged, Renovate, gitleaks                                   |
| Alojamento         | Vercel (ver ADR 005)                                                                                       |

## Justificação

- O Astro não envia JavaScript por defeito e pré-gera todas as páginas: cumpre o princípio "funciona sem JS" e os orçamentos de 30 KB.
- Validação dos dados com esquemas Zod e um carregador próprio (`src/lib/data`), corrido no início do build: o build falha com dados inválidos ou `por-verificar`. Escolhido em vez das Content Collections do Astro (Fase 2) porque as regras entre ficheiros (IDs únicos, categorias e concelhos existentes, regras de publicação) ficam numa função pura, testada com Vitest e reutilizada pelo relatório de verificação.
- Sem framework de UI: o pouco que é interativo (questionário, filtros, saída rápida, partilha) cabe em TypeScript puro com poucos KB.
- Estilos e scripts em ficheiros externos permitem uma CSP sem `unsafe-inline` (ver ADR 005).

## Consequências

- Qualquer dependência nova de runtime tem de ser justificada e medida contra o orçamento.
- A interatividade é escrita à mão; mantemo-la pequena e testada.
- O site é portável: qualquer alojamento estático serve a pasta `dist/`.

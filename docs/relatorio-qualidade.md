# Relatório de qualidade — lançamento do MVP

- **Data:** 2026-12-13
- **Versão:** a do commit que junta este ficheiro.
- **Como repetir:** `npm run verify`. Corre tudo o que está abaixo e falha se alguma meta não for cumprida. O CI faz o mesmo a cada alteração.

## 1. Resumo

| Área                                                | Meta                           | Resultado                                                                                                                                           |
| --------------------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lighthouse (telemóvel, 4G lento, CPU 4× mais lento) | ≥ 98 nas 4 categorias          | **100** em tudo nas 11 páginas que podem ser indexadas. As páginas de resultados sem JS levam `noindex` de propósito, por isso não contam para SEO. |
| Apdex de carregamento [T = 1 s, LCP]                | ≥ 0,94                         | **1,00** (36 de 36 carregamentos satisfeitos; LCP entre 755 e 762 ms)                                                                               |
| Apdex de interações [T = 0,1 s]                     | ≥ 0,94                         | **1,00** (70 de 70; p75 32 ms, máximo 64 ms)                                                                                                        |
| CLS                                                 | ≈ 0                            | **0,000** em todas as páginas medidas                                                                                                               |
| HTML + CSS da página inicial                        | ≤ 30 KB gzip                   | cerca de 9 KB (HTML 3,4 KB e CSS 5,6 KB, um só ficheiro para o site todo)                                                                           |
| JS da página inicial                                | ≤ 30 KB gzip                   | cerca de 2 KB                                                                                                                                       |
| Primeira visita                                     | ≤ 150 KB                       | 13 a 29 KB transferidos, conforme a página                                                                                                          |
| Pré-cache offline                                   | ≤ 250 KB gzip                  | 114 KB                                                                                                                                              |
| axe (WCAG 2.2 A/AA e boas práticas)                 | 0 violações sérias ou críticas | **0** em todas as páginas testadas, em telemóvel e computador, nos modos claro e escuro                                                             |
| Testes                                              | todos a passar                 | 175 unitários e mais de 360 E2E e de acessibilidade                                                                                                 |

## 2. Desempenho

### Lighthouse

Medido com o Lighthouse 13.8 (Apache-2.0, só para desenvolvimento), no build com os registos de teste, 3 vezes por página. Conta o pior resultado das três.

| Página                        | Perf. | Acess. | Boas práticas | SEO             | LCP    | KB  |
| ----------------------------- | ----- | ------ | ------------- | --------------- | ------ | --- |
| `/`                           | 100   | 100    | 100           | 100             | 762 ms | 14  |
| `/ajuda-urgente`              | 100   | 100    | 100           | 100             | 757 ms | 20  |
| `/encontrar-ajuda`            | 100   | 100    | 100           | 100             | 758 ms | 29  |
| `/ajuda/comida`               | 100   | 100    | 100           | 100             | 757 ms | 14  |
| `/concelho/vila-nova-de-gaia` | 100   | 100    | 100           | 100             | 758 ms | 23  |
| `/recurso/…`                  | 100   | 100    | 100           | 100             | 759 ms | 23  |
| `/apoios`                     | 100   | 100    | 100           | 100             | 756 ms | 14  |
| `/pesquisa`                   | 100   | 100    | 100           | 100             | 756 ms | 18  |
| `/sobre`                      | 100   | 100    | 100           | 100             | 757 ms | 15  |
| `/en`                         | 100   | 100    | 100           | 100             | 755 ms | 14  |
| `/en/find-help`               | 100   | 100    | 100           | 100             | 757 ms | 28  |
| `/r/…` (resultados sem JS)    | 100   | 100    | 100           | n/a (`noindex`) | 755 ms | 22  |

### O que mudou nesta fase para chegar aqui

Na primeira medição, o Apdex de carregamento foi **0,71**.

- **Servidor local sem compressão.** O servidor de testes enviava os ficheiros sem compressão, ao contrário da Vercel. Passou a comprimir com Brotli e gzip, e o Apdex subiu para 0,88. Isto corrige a medição, não o site.
- **Um só ficheiro de CSS para o site todo** (5,6 KB gzip). Antes havia até 8 pedidos de CSS antes da primeira imagem do ecrã. Agora há um só, que fica em cache para as páginas seguintes.
- **Questionário:** a animação de entrada atrasava a primeira pergunta 300 ms. Agora só anima quando se muda de passo.
- **Pesquisa:** o formulário aparecia só depois do JS, o que fazia a página saltar (CLS 0,078). Agora está no HTML e só se esconde sem JS, com `<noscript>` e `/nojs.css`.

### Apdex de interações

Medido com `scripts/apdex-interactions.mjs`, no Chromium com o CPU 4× mais lento. Repete 5 vezes três percursos:

- o questionário completo, com filtros;
- a pesquisa;
- os menus.

Usa o tempo de cada toque até à resposta no ecrã, que é a mesma medida do INP. O browser não regista interações mais rápidas do que 16 ms. Ficam de fora, por isso o valor é prudente.

## 3. Acessibilidade

### Automático, a cada alteração

- **axe** com as regras WCAG 2.2 A/AA e as boas práticas: 27 páginas e os três passos do questionário, em telemóvel e computador, nos modos claro e escuro.
- **Reflow a 320 px** (equivale a zoom de 400%): 18 páginas, sem barra horizontal.
- **Espaçamento de texto aumentado** (WCAG 1.4.12): nada fica cortado.
- **Alto contraste** (`forced-colors`): o foco e os contornos dos botões continuam visíveis.
- **Só teclado:** o questionário completo, até ao botão "Ligar" do primeiro resultado.
- **Sem JavaScript:** questionário, resultados e ajuda urgente.
- **Saída rápida:** botão e `Esc` duas vezes, em menos de 100 ms, e limpa a sessão.
- **Contraste** dos tokens de cor, calculado nos testes unitários.

### Manual: ainda por fazer

- Os testes com **NVDA, VoiceOver e TalkBack** e com **pessoas do público** não podem ser feitos por mim. O protocolo, as tarefas e a tabela de registo estão em [`testes-manuais.md`](testes-manuais.md).
- Por isso, a declaração em `/acessibilidade` diz **"parcialmente conforme"**. Só deve passar a "conforme" depois desses testes.

## 4. Segurança e privacidade

- **Cabeçalhos:**
  - CSP estrita (`script-src 'self'`, sem `unsafe-inline`, `frame-ancestors 'none'`);
  - HSTS de 2 anos;
  - `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`;
  - COOP e CORP `same-origin`.
- **Nada de fora:** zero recursos de terceiros, zero cookies, zero `localStorage`. As respostas e a pesquisa ficam só no `sessionStorage`. O build verifica as 7790 páginas.
- **Pesquisa:** o campo não tem `name`. Mesmo que o formulário seja enviado sem JS, o texto nunca vai para o URL.
- **Contacto para vulnerabilidades:** `/.well-known/security.txt` (RFC 9116).
- **Segredos e dependências:**
  - o gitleaks corre a cada alteração;
  - o `npm audit` falha o CI com vulnerabilidades altas ou críticas, e hoje não há nenhuma;
  - há 4 avisos moderados no `css-what`, explicados nos problemas conhecidos.
- **Dependências do site:** só duas, `astro` e `uqr`. As GitHub Actions estão fixadas por SHA.

## 5. Problemas conhecidos

| Problema                                                    | Impacto                                                                 | O que fazer                                                                                              |
| ----------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Testes com leitores de ecrã e pessoas por fazer             | Pode haver barreiras que só pessoas encontram                           | Seguir `testes-manuais.md` antes de divulgar                                                             |
| `css-what` com 4 avisos moderados (vem de `astro` › `svgo`) | Nenhum: só corre no build, sobre SVG nossos, e não vai para o site      | Atualizar quando o Astro trouxer a versão corrigida. O `npm audit fix --force` faria downgrade do Astro. |
| Build com cerca de 7800 páginas (cerca de 18 s)             | Só o tempo de build                                                     | Aceite (ADR 008)                                                                                         |
| Os testes E2E dependem do ritmo da máquina                  | Falhas falsas com a máquina sobrecarregada ou em suspensão              | Os testes esperam por `#quiz[data-ready]`. Num PC, não deixar o computador suspender durante o `verify`. |
| Endereço final (`site`) provisório                          | URLs canónicos, `security.txt` e QR apontam para `dar-a-mao.vercel.app` | Atualizar `astro.config.mjs` quando houver domínio                                                       |
| Dados reais por verificar                                   | Só os registos `verificado` são publicados                              | Rever os PRs de dados (#22 e #23)                                                                        |

## 6. Correções feitas durante a auditoria

- **Municípios.** Quem escrevia o concelho antes de a lista chegar (rede lenta ou escrita rápida) não via sugestões. Quem carregava logo em "Ver ajuda" recebia um erro, mesmo com um nome válido. Agora as sugestões aparecem quando a lista chega, e "Ver ajuda" espera por ela. Há um teste novo para isto.
- **Impressão.** Com o CSS num só ficheiro, a regra dos cartazes que esconde o rodapé de impressão aplicava-se ao site todo. Agora está limitada à página dos cartazes, e o teste de impressão apanhou o problema.

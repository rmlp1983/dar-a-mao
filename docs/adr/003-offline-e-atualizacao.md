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

## Implementação (Fase 5, 2026-12-12)

O que mudou em relação à decisão acima, e porquê:

- **Não há `data-version.json`.** A versão (data dos dados + carimbo do build) vai dentro do próprio `/sw.js`, que é servido com `Cache-Control: no-cache`. Cada deploy muda o ficheiro, o browser instala o novo worker e a ativação apaga as caches antigas. Um ficheiro só, menos um pedido, o mesmo efeito.
- **A página do concelho escolhido não é pré-carregada.** Pedi-la em segundo plano revelaria ao servidor a resposta dada no questionário (ADR 002). O questionário funciona offline na mesma, porque usa os dados JSON (`/d/cartoes`, `/d/concelhos.json`), que são iguais para toda a gente e estão no pré-cache.
- **O pré-cache é igual para toda a gente:** início, ajuda urgente, questionário, pesquisa, apoios, documentos, concelhos, sugerir, `/sem-ligacao`, todas as páginas de necessidade, as fichas de apoios e documentos, os dados JSON, o manifest e os ícones. Junta-se o CSS e o JS que essas páginas usam (incluindo os módulos que o JS importa).
- **As páginas visitadas também ficam guardadas** (stale-while-revalidate), exceto as fichas sensíveis (`/recurso/c-…`, `/apoios/c-…`), que nunca são guardadas por navegação.
- **24 horas:** cada cópia leva a hora em que foi guardada. Com mais de 24 h, só é usada se a rede falhar. Pedidos à rede têm um limite de 8 s.
- Uma página nunca guardada, sem rede, mostra `/sem-ligacao` (com o 112 e o 144).
- **Indicador offline:** uma linha discreta por baixo da barra de emergência, com a data dos dados da cópia que está a ser vista.

Medido no build (`npm run budgets`): `sw.js` com 2,2 KB gzip. Pré-cache com cerca de 100 KB gzip: 26 páginas e ficheiros de dados (84 KB) e 22 ficheiros CSS/JS (16 KB). O limite está em 250 KB e é verificado em cada build.

Testes: `tests/e2e/offline.spec.ts`. Cobrem o funcionamento sem rede depois da primeira visita (incluindo o questionário), o indicador, a página `/sem-ligacao`, o manifest e a limpeza das caches de versões anteriores.

### Limites conhecidos

- A cache guarda as páginas não sensíveis que a pessoa visitou. Quem tiver acesso ao dispositivo e souber procurar nas ferramentas do browser pode vê-las, tal como no histórico. A saída rápida não apaga esta cache: apagá-la tiraria também o acesso offline. As páginas de violência nunca são guardadas por navegação. A página `/ajuda/contactos-protecao` está no pré-cache de toda a gente, por isso a sua presença não revela nada.

## Cartões locais num ficheiro à parte (2026-12-14)

Com os Espaços Cidadão e as Lojas do Cidadão de todo o país (mais de 1200 serviços), o ficheiro com todos os cartões passou de poucos KB para 150 KB comprimidos por língua. O pré-cache da primeira visita passava o limite de 250 KB.

- **Decisão:** os cartões foram divididos em dois ficheiros, ambos iguais para toda a gente:
  - `/d/cartoes` tem os serviços nacionais. Continua no pré-cache, por isso o questionário funciona offline depois da primeira visita, como antes.
  - `/d/cartoes-locais.json` tem os serviços locais e regionais. É descarregado quando o questionário abre e o service worker guarda-o. Na primeira visita, o worker ainda não controla a página, por isso o questionário pede o ficheiro outra vez quando ele assume o controlo.
- **Rejeitado:** um ficheiro por concelho (`/d/cartoes/1317`). Seria mais pequeno, mas o pedido revelaria ao servidor o concelho escolhido. Isso quebra o ADR 002: as respostas não saem do dispositivo.
- **Consequência:** sem rede e sem nunca ter aberto o questionário com rede, os resultados mostram só os serviços nacionais. Aparece um aviso a dizer que os serviços perto de ti surgem quando houver ligação, nunca um falso "não há serviços locais".
- **Formato compacto (2026-12-15):** com 2258 serviços locais, o ficheiro chegou a 275 KB comprimidos e 5,2 MB de HTML para o telemóvel ler. Passou a ser `/d/cartoes-locais.json` (132 KB comprimidos, 0,7 MB):
  - Os cartões continuam a ser desenhados uma só vez, no build, por `ResourceCard.astro`. O ficheiro guarda um modelo por cada forma de cartão e só os valores que mudam (`src/lib/card-pack.ts`).
  - O build falha se, ao desempacotar, algum cartão não ficar exatamente igual ao original.
  - O dispositivo só constrói os cartões que servem o concelho escolhido.
  - **Rejeitado:** desenhar os cartões no dispositivo a partir dos dados. Seria preciso manter o mesmo cartão escrito em dois sítios, nas duas línguas.
- **Textos repetidos uma só vez (2026-12-16):** com 3358 serviços locais, o ficheiro chegou a 292,5 KB. O formato mudou, com os mesmos cartões: os textos que aparecem mais de uma vez ficam numa lista única, o que é igual em todos os valores (`mailto:`) fica no modelo, e as posições são guardadas como distâncias. Ficou em 249,3 KB (menos 15 %), e em 246,3 KB depois de saírem 22 registos.
  - **Rejeitado:** dividir o ficheiro em partes. O telemóvel teria de descarregar todas na mesma, ou o pedido revelaria a região escolhida.
- **A vigiar:** os ficheiros locais crescem com os dados. `scripts/precache-report.mjs` falha se algum passar de 300 KB comprimidos.
- **Índice de pesquisa, mesma regra:** `/d/pesquisa.json` (páginas, serviços nacionais, apoios, documentos e concelhos) continua no pré-cache. `/d/pesquisa-locais.json` tem os serviços locais e é descarregado na primeira pesquisa. Sem ele, a pesquisa offline usa só a parte guardada e diz que ainda não procurou nos serviços locais. Assim, o pré-cache deixa de crescer com os dados locais (205,9 KB em 14/12/2026).

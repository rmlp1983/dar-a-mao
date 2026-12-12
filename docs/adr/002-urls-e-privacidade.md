# ADR 002 — Estratégia de URLs, privacidade e discrição

- **Estado:** aceite
- **Data:** 2026-12-12
- **Impacto:** ⚠ privacidade e segurança física das pessoas utilizadoras

## Contexto

Há utilizadores em risco (por exemplo, vítimas de violência doméstica que partilham o telemóvel com o agressor). O histórico do browser, o URL, o título do separador e as pré-visualizações de links podem revelar o que a pessoa procurou. Ao mesmo tempo, os técnicos precisam de partilhar links de categoria e concelho, e o SEO local ajuda as pessoas a encontrar o site.

## Decisão

1. **Páginas não sensíveis têm URLs legíveis e pré-geradas**: `/ajuda/comida`, `/concelho/vila-nova-de-gaia`, `/concelho/vila-nova-de-gaia/comida`. Servem SEO e partilha por técnicos.
2. **Categorias sensíveis usam um caminho neutro**: violência e insegurança vive em `/ajuda/contactos-protecao`, com título "Guia Útil — Contactos" e meta OG neutras.
3. **Questionário com JS**: as respostas ficam só em memória e em `sessionStorage`. Não vão para o URL. O questionário ocupa uma única página, para criar o mínimo de entradas no histórico.
4. **Questionário sem JS**: formulários `GET` com **códigos neutros** (`?c=a3&l=1317`) em vez de palavras. O mapa de códigos não é óbvio para quem olha para o histórico.
5. **Título do separador**: sempre "Guia Útil — <assunto>". "Dar a Mão" aparece só no conteúdo da página. O nome é configurável em `src/config/site.ts`.
6. **Saída rápida**: limpa `sessionStorage` e o estado em memória e faz `location.replace('https://www.ipma.pt/')`. Botão fixo e tecla Esc duas vezes. Destino configurável.
7. **Sem cookies, sem `localStorage` com respostas, sem analytics** (ver ADR 004), sem recursos de terceiros.

## Limitações assumidas (comunicadas com honestidade na interface)

- **Nenhuma página web consegue apagar o histórico do browser.** `location.replace` só substitui a entrada atual. Páginas do site visitadas antes continuam no histórico. Mitigamos com o questionário numa só página e explicamos em `/seguranca-online` como usar navegação privada e limpar o histórico.
- O alojamento (Vercel) regista tecnicamente pedidos (IP, user-agent). A página `/privacidade` di-lo.
- Os códigos neutros sem JS reduzem, mas não eliminam, a informação presente no histórico.

## Consequências

- O SEO da marca "Dar a Mão" fica mais fraco; o SEO por necessidade e concelho mantém-se.
- Todas as páginas sensíveis são testadas (título, OG e URL neutros) no E2E.

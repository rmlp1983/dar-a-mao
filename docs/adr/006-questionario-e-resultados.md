# ADR 006 — Questionário e resultados (Fase 3)

- **Estado:** aceite
- **Data:** 2026-12-12
- **Impacto:** ⚠ privacidade (as respostas ao questionário)

## Decisão

1. **Com JavaScript**, o questionário e os resultados vivem todos em `/encontrar-ajuda`. O URL nunca muda e as respostas ficam em memória e em `sessionStorage` (limpo pela saída rápida).
   - O browser descarrega dois ficheiros **iguais para toda a gente**: `/d/concelhos.json` (6 KB comprimido) e `/d/cartoes` (todos os cartões publicados, já renderizados). Filtra e ordena no dispositivo. **O servidor nunca fica a saber a necessidade nem o concelho.** Um teste E2E falha se algum pedido de rede contiver as respostas.
   - A localização (opcional, só a pedido) é convertida no concelho mais próximo no dispositivo e descartada.
   - O botão Voltar funciona com `history.pushState` no mesmo URL.
2. **Sem JavaScript**, o percurso faz-se com links e um formulário `GET` com códigos neutros: `/encontrar-ajuda` → `/encontrar-ajuda/a1` → `/resultados?c=a1&l=1317`. A Vercel reescreve esse URL para a página pré-gerada `/r/1317/a1` (`vercel.json`, `rewrites` com `has`). São geradas 12 necessidades × 309 opções de local = 3708 páginas (cerca de 2 KB comprimidos cada). Não são indexadas.
3. **Pergunta 4 (situações)**: aparece nos resultados como "Alguma destas situações se aplica? (opcional)", em vez de um ecrã próprio. Assim o percurso cabe em 4 toques (página inicial, necessidade, concelho, Ver ajuda). Só reordena e realça. Nunca esconde ajuda.
4. **Ordenação** (`src/lib/results.ts`, partilhada pelo build e pelo browser): emergência e 24 h relevantes, depois local, distrital/regional (por distrito ou NUTS III) e nacional.
5. **"Aberto agora"** é calculado no dispositivo (`src/lib/opening-hours.ts`): fuso Europe/Lisbon, Atlantic/Azores ou Atlantic/Madeira, feriados nacionais (Páscoa, Sexta-feira Santa e Corpo de Deus calculados), períodos que passam a meia-noite. Num feriado sem horário de feriado nos dados, mostra "o horário pode variar" em vez de adivinhar.
6. **Testes locais iguais à produção**: `scripts/serve.mjs` serve `dist/` aplicando as regras do `vercel.json` (cabeçalhos com a CSP, URLs limpos, `rewrites`). O Playwright usa-o, por isso os testes E2E correm já com a CSP real.

## Limitações

- O percurso sem JS deixa os códigos neutros no histórico e nos registos técnicos do alojamento (aceite no ADR 002).
- Os feriados regionais e municipais não estão incluídos. Entram como dados verificados (campo a acrescentar) quando forem confirmados nas fontes oficiais.
- O filtro "Perto de mim" fica para depois: precisa de coordenadas verificadas de cada serviço.
- A regra `rewrites` tem de ser confirmada num deploy real da Vercel. O servidor local reproduz apenas as regras usadas neste projeto.

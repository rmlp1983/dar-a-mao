# ADR 008 — Línguas (F11)

- **Estado:** aceite
- **Data:** 2026-12-12

## Contexto

O MVP tem de estar completo em português e ter inglês nas páginas essenciais: ajuda urgente, questionário e resultados. Tem de ficar preparado para outras línguas, incluindo línguas da direita para a esquerda (árabe), numa fase seguinte.

## Decisão

- **Textos de interface em dicionários**:
  - `src/i18n/pt.ts` e `src/i18n/en.ts` para as páginas;
  - `src/i18n/client.ts` para os scripts do browser, separado para não meter os dicionários completos no JS.
  - O tipo obriga o inglês a ter todas as chaves do português. Um teste verifica que os marcadores (`{place}`) são os mesmos nas duas línguas.
- **Uma vista por página, duas rotas.** As páginas bilingues vivem em `src/views/` e recebem `locale`. Os ficheiros em `src/pages/` e `src/pages/en/` só as chamam:

  | Português          | Inglês            |
  | ------------------ | ----------------- |
  | `/`                | `/en`             |
  | `/ajuda-urgente`   | `/en/urgent-help` |
  | `/encontrar-ajuda` | `/en/find-help`   |
  | `/resultados`      | `/en/results`     |

  Os resultados sem JS existem nas duas línguas (`/r/…` e `/en/r/…`).

- **`hreflang`** (pt-PT, en, x-default = português) só nas páginas que existem nas duas línguas. A ligação para mudar de língua está no fim do menu. Numa página que só existe em português, a ligação leva à página inicial em inglês.
- **O conteúdo fica em português.** Nomes, descrições, notas e moradas vêm dos ficheiros de dados e não são traduzidos. Nas páginas em inglês:
  - esse conteúdo leva `lang="pt-PT"`, para os leitores de ecrã o lerem corretamente (WCAG 3.1.2);
  - aparece a nota "only available in Portuguese".
- **O que é gerado a partir dos dados é traduzido:** horários ("Weekdays, 9:00 to 17:00"), "aberto agora", datas de verificação e nomes das necessidades (campo `en` obrigatório na taxonomia).
- **Direita para a esquerda:** `htmlDir` em `src/i18n/index.ts` define o `dir` da página, e o CSS novo usa propriedades lógicas (`margin-inline`, `padding-block`). Juntar árabe implica:
  - um dicionário;
  - uma entrada em `htmlDir`;
  - rever o CSS antigo que ainda use `left`/`right`.
- **Offline:** o pré-cache inclui as três páginas inglesas essenciais e `/d/cards-en`.

## Consequências

- O número de páginas quase duplica (cerca de 7800) por causa dos resultados sem JS em inglês. O build passa de cerca de 9 s para cerca de 18 s.
- Uma nova string de interface tem de ser escrita nas duas línguas: o build falha se faltar.

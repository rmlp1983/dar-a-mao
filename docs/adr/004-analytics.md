# ADR 004 — Analytics

- **Estado:** aceite
- **Data:** 2026-12-12
- **Impacto:** ⚠ privacidade

## Decisão

**Nenhuma analytics no MVP.** Nem Vercel Analytics, nem Speed Insights, nem scripts de terceiros.

## Opção futura documentada: GoatCounter

Contador agregado, sem cookies, gratuito para projetos sem fins lucrativos.

| Prós                                                | Contras                                                                   |
| --------------------------------------------------- | ------------------------------------------------------------------------- |
| Saber que páginas de concelho e categoria são úteis | Envia um pedido a um terceiro (exige mudar a CSP `connect-src`/`img-src`) |
| Medir adoção para convencer parceiros               | O terceiro vê o IP de quem visita, mesmo sem o guardar                    |
| Sem cookies nem dados pessoais guardados            | Contradiz a promessa simples "zero terceiros"                             |
|                                                     | Páginas sensíveis teriam de ficar excluídas                               |

Se for adotado: só contagens de páginas, excluir páginas sensíveis, atualizar `/privacidade` e a CSP, e registar um novo ADR.

## Alternativa sem terceiros

Métricas qualitativas: número de parceiros que divulgam, feedback dos técnicos e testes com utilizadores.

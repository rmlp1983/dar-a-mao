# Plano de implementação por fases

Cada fase termina com testes e verificações automáticas a passar, um commit em Conventional Commits e um resumo curto: o que foi feito, o que falta, riscos e métricas.

| Fase                                    | Entregáveis                                                                                                                                                                                                                                                                                                     | Critério de pronto                                                          |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| **0. Planeamento**                      | ADR 001–005, estrutura do repositório, backlog em issues, README                                                                                                                                                                                                                                                | Plano aprovado, issues criadas                                              |
| **1. Fundações**                        | Projeto Astro + TypeScript, tokens e temas (claro, escuro, contraste forçado), layout base, barra de emergência em HTML puro, saída rápida (botão e Esc duas vezes), cabeçalhos de segurança (`vercel.json`), `security.txt`, CI (lint, tipos, testes, gitleaks, audit, orçamentos), deploy de pré-visualização | axe sem violações sérias, barra de emergência sem JS, saída rápida < 100 ms |
| **2. Dados**                            | Esquemas Zod com as regras de validação, taxonomia com sinónimos, 308 concelhos (CAOP) com fonte e versão, linhas nacionais confirmadas na fonte, ficheiros de recolha da AMP, relatório de verificação, despublicação aos 12 meses                                                                             | O build falha com `por-verificar`, telefones inválidos ou URLs não `https:` |
| **3. Questionário e resultados**        | F2 e F3 com e sem JS, pesquisa de concelho tolerante, geolocalização opcional no dispositivo, ordenação, "aberto agora" (Lisboa/Açores, feriados, mudança de hora), estado vazio, chips, `aria-live`                                                                                                            | ≤ 4 toques até aos resultados, testes de horários completos, E2E sem JS     |
| **4. Fichas, apoios e pesquisa**        | F4, F5, F6 (apoios validados na fonte), checklist de documentos, `/documentos/[id]`, schema.org, Pagefind                                                                                                                                                                                                       | Pesquisa com sinónimos e erros, apoios publicados com fonte                 |
| **5. PWA, partilha e técnicos**         | Service worker e offline, indicador offline, partilha e impressão A4, QR code, `/para-tecnicos` e cartazes A4/A5                                                                                                                                                                                                | E2E offline, impressão validada                                             |
| **6. Línguas e páginas institucionais** | i18n com EN essencial, `hreflang`, páginas institucionais, `/seguranca-online`, `/como-verificamos`                                                                                                                                                                                                             | —                                                                           |
| **7. Qualidade e lançamento**           | Auditoria com as 4 skills, testes com leitores de ecrã, relatório Lighthouse, Apdex de laboratório e axe                                                                                                                                                                                                        | Orçamentos cumpridos no CI                                                  |
| **8. Operação**                         | Workflow semanal (lychee, revisões vencidas, issue automática), templates de issues, guia de curadores, guia de deploy e domínio, kit de divulgação                                                                                                                                                             | —                                                                           |

## Decisões tomadas na Fase 0

- Stack: ADR 001. URLs e privacidade: ADR 002. Offline: ADR 003. Analytics (nenhuma): ADR 004. Alojamento Vercel: ADR 005.
- **Verificação de dados:** quem desenvolve propõe dados com fonte e data em `por-verificar`. O mantenedor muda para `verificado` no pull request, com o seu pseudónimo em `verifiedBy`.
- **Email de contacto:** endereço dedicado ao projeto, configurado num único sítio (`src/config/site.ts`). Enquanto for placeholder, o build de produção falha.
- **Nome neutro:** "Guia Útil" no separador e no manifest. Saída rápida para `https://www.ipma.pt/`.

## Orçamentos de performance (o CI falha se forem ultrapassados)

- HTML + CSS críticos da página inicial ≤ 30 KB comprimidos
- JavaScript total da página inicial ≤ 30 KB comprimidos
- Primeira visita ≤ 150 KB (sem o pré-cache offline)
- Sem fontes web
- Metas: LCP ≤ 1,5 s, INP ≤ 100 ms, CLS ≈ 0, Lighthouse ≥ 98, Apdex ≥ 0,94 [T = 1 s páginas, T = 0,1 s interações]

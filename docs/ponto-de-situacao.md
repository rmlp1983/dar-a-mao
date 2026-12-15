# Ponto de situação — 15/12/2026

Para retomar o trabalho no dia seguinte. Atualizar este ficheiro no fim de cada sessão.

## O que está publicado no `main`

| Dados                       | Quantidade | Fonte                                                                        |
| --------------------------- | ---------: | ---------------------------------------------------------------------------- |
| Linhas e serviços nacionais |         12 | sites oficiais (PR #22)                                                      |
| Guias de apoios             |         10 | seg-social.pt, gov.pt, DL 166/2026 (PSU)                                     |
| Documentos comuns           |          4 | gov.pt, SNS24 (PR #32)                                                       |
| Serviços locais Gaia/Porto  |         40 | cm-gaia.pt, cm-porto.pt, AIMA (PR #33)                                       |
| Lojas e Espaços Cidadão     |      1 240 | ARTE, dados.gov.pt, CC BY 4.0 (PR #34), 252 de 308 concelhos                 |
| CLAIM (apoio a migrantes)   |        149 | aima.gov.pt/pt/claim (PR #37, substitui #35)                                 |
| Área Metropolitana do Porto |         23 | sites das 15 câmaras (PR #36)                                                |
| CPCJ                        |        309 | cndcj.gov.pt/onde-estao (PR #39), com as 6 anteriores cobre os 308 concelhos |
| Segurança Social            |        327 | seg-social.pt, Canal Presencial, com horários; 306 de 308 concelhos          |
| Distrito de Lisboa          |         88 | sites das câmaras e da Santa Casa de Lisboa, 16 concelhos                    |
| Distrito de Setúbal         |         55 | sites das 13 câmaras; GIP das listas do IEFP                                 |
| Serviços de emprego (IEFP)  |         82 | iefp.pt, uma página por serviço                                              |

Código: os cartões de resultados e o índice de pesquisa estão divididos em parte nacional (no
pré-cache, 206,6 KB de 250 KB) e parte local (um só ficheiro igual para todos, descarregado na
primeira utilização). Ver ADR 003, secção "Cartões locais num ficheiro à parte".

## Próximos passos (por ordem)

1. **Redes nacionais: feitas** (CPCJ, Segurança Social, IEFP). Ficou por fazer:
   - Alcochete e Mesão Frio não têm balcão na lista da Segurança Social.
   - Cada serviço do IEFP serve vários concelhos, mas a página não os lista em texto. Por agora, cada
     registo só aparece no concelho onde fica.
   - Os Espaços Cidadão atendem sem marcação, segundo o guia do gov.pt; os registos ainda dizem que
     pode ser preciso marcar.
2. **Distrito de Lisboa: feito**, com falhas conhecidas:
   - Alenquer: a página do atendimento social não tem telefone nem morada.
   - Odivelas: a página não fala do SAAS; o contacto de apoio à vítima é de 2018 e ficou de fora.
   - Cadaval: a página do SAAS da Misericórdia é de 2023 e ficou de fora.
   - Faltam GIP em quase todos os concelhos. Estão na lista do IEFP (ver "Como repetir a recolha"),
     que também serve para rever os telefones dos que já temos.
   - Falta o apoio alimentar na maioria dos concelhos.
3. **Distrito de Setúbal: feito**, com falhas conhecidas:
   - Almada: o site não tem página do SAAS com contactos; ficou a Linha Almada Próxima.
   - Alcochete e Sines: a lista do IEFP não tem GIP nestes concelhos.
   - Barreiro: a página das Lojas Comunitárias não tem contactos.
   - Sesimbra: o guia de recursos (cantinas, apoio alimentar) não tem data e ficou de fora.
   - Santiago do Cacém: o horário do SAAS vem de um PDF sem data. Confirmar por telefone.
   - Seixal: a página das cantinas não tem data e a da equipa de rua é de 2017.
   - Falta o apoio alimentar em todos os concelhos, menos Montijo e Seixal.
4. **Depois, distrito a distrito**, nas páginas de cada câmara, como na Área Metropolitana do Porto:
   ação social/SAAS, CPCJ, GIP, apoio alimentar. Os ficheiros em `data/_a-recolher/` são modelos
   do que procurar em cada concelho.
5. **Depois de 31/12/2026**: pôr o guia do RSI como `desatualizado`; rever as tarifas sociais da
   água e o aviso do subsídio social de desemprego.
6. **15/01/2027**: rever o guia da PSU (página do serviço, canal de pedido, documentos).
7. **Só quando o dono do projeto disser**: deploy na Vercel, registo de dar-a-mao.pt, testes manuais
   com leitores de ecrã e pessoas reais (`docs/deploy-vercel.md`, `docs/testes-manuais.md`).

## A vigiar: tamanho dos ficheiros

- `/d/cartoes-locais.json` tem 132 KB comprimidos, depois de passar a um formato compacto (antes, 275 KB).
  O limite é 300 KB e é verificado no CI. Ver ADR 003.
- O pré-cache está em 219 KB de 250 KB. Cresce com as listas de concelhos das páginas de cada
  necessidade e para quando todos os concelhos estiverem listados.

## Como repetir a recolha

- **CPCJ:** o mapa carrega um JSON público (recurso `locations` da página `onde-estao`).
- **Segurança Social:** a lista só aparece num browser; o horário está em "Mostrar mais".
- **GIP:** o IEFP publica uma lista em PDF por região, com morada, telefone e email de cada gabinete.
  Encontrar a versão mais recente com uma pesquisa por "Rede GIP" e a região (a página do IEFP não
  abriu fora do browser). Ler as páginas do PDF como
  imagem: ao extrair o texto, as colunas saem trocadas.
- **IEFP, serviços de emprego:** recusa pedidos automáticos com uma página "Request Rejected" e código 200. O verificador de
  ligações não deteta isto: confirmar no browser.

## Regras que se mantêm

- Nunca inventar contactos, horários ou moradas. Sem horário na fonte, fica "Horário por confirmar".
- Sem código postal na fonte, não há canal presencial; a morada vai para "como aceder".
- Não publicar emails com o nome de uma pessoa.
- Nada do questionário vai para o URL ou para a rede (ADR 002).
- Os dados de concelhos continuam a vir da CAOP.
- Commits com muitos ficheiros: no Windows o lint-staged falha com mais de ~1 000 ficheiros;
  fazer commits de 50 (com nomes compridos, 90 já falha).
- PRs empilhados: ao fundir um com `--delete-branch`, o GitHub fecha o PR seguinte. Fundir sem
  apagar o ramo, mudar a base do seguinte para `main` e só depois apagar o ramo.

# Guia para quem cuida dos dados

Este guia é para quem junta, verifica e mantém a informação do site: telefones, moradas, horários e regras dos apoios. Não é preciso saber programar. Basta editar ficheiros de texto no GitHub e abrir um pull request (PR).

As pessoas que usam o site podem estar em crise. Um telefone errado pode custar uma noite na rua. Por isso, a regra mais importante é esta:

> **Nunca inventes dados.** Se não confirmaste numa fonte oficial, não publicas. É melhor ter menos informação do que ter informação errada.

## 1. Regras

- **Só fontes oficiais**, por esta ordem de preferência:
  1. o site da própria entidade;
  2. sites `.gov.pt`, da Segurança Social, do SNS ou da câmara municipal;
  3. a Rede Social ou o CLAS do concelho;
  4. um telefonema para o próprio serviço.
     Não serve: redes sociais de terceiros, listas antigas, "toda a gente sabe" ou memória.
- **Cada dado publicado tem fonte e data** (`sources`). Se o confirmaste por telefone, a fonte é o site do serviço e o método é `telefone`.
- **Sem dados pessoais.** Nunca escrevas nomes de técnicos ou de utentes, nem emails ou telemóveis pessoais. Isto vale para os ficheiros, as issues e os PRs, que são todos públicos. Em `verifiedBy` usa um pseudónimo.
- **Segurança física: moradas de casas de abrigo nunca.** São confidenciais por lei. Na categoria `protecao`, uma morada só entra se a fonte oficial a publicar, e tens de o confirmar com `addressIsPublic: true`. Sem isso, o build falha de propósito. Na dúvida, publica só o telefone.
- **Os valores dos apoios mudam todos os anos.** Explica quem pode pedir e como, e liga para a fonte. Não escrevas montantes.
- **Não copies listas inteiras** de outras entidades (diretórios, listas de parceiros). Confirma cada serviço, um a um, na sua fonte oficial e escreve com as tuas palavras.
- **Licença dos contributos.** Ao contribuir (pull request, issue ou email com dados ou textos), aceitas que o teu contributo fica disponível com a mesma licença do projeto: [CC BY-SA 4.0](LICENSE-CONTENT) para dados e textos, [MIT](LICENSE) para código. Só envies o que escreveste tu ou o que vem de factos publicados numa fonte oficial.
- **Linguagem simples** (nível B1): frases curtas, palavras do dia a dia, sem siglas por explicar. A `shortDescription` tem no máximo 140 caracteres.

## 2. Estados de um registo

| Estado          | Significa                                                    | Aparece no site?                                                 |
| --------------- | ------------------------------------------------------------ | ---------------------------------------------------------------- |
| `por-verificar` | Rascunho: falta confirmar                                    | **Não.** O build falha se um destes estiver em `data/resources`. |
| `verificado`    | Confirmado numa fonte oficial, com data, pseudónimo e método | Sim                                                              |
| `desatualizado` | Sabemos que mudou e ainda não corrigimos                     | Não                                                              |
| `arquivado`     | O serviço fechou                                             | Não (fica para histórico)                                        |

O próprio build aplica os prazos:

| Prazo depois da verificação | O que acontece                                               |
| --------------------------- | ------------------------------------------------------------ |
| 3 meses                     | Aviso para rever as linhas de emergência (`emergency: true`) |
| 6 meses                     | O site mostra "informação antiga"                            |
| 12 meses                    | O registo **sai do site** até ser verificado de novo         |

## 3. Juntar um serviço novo

1. **Começa pelo ficheiro de recolha do concelho**, em `data/_a-recolher/<concelho>.yaml`. Se não existir, quem tem o projeto no computador corre `node scripts/new-collection-file.mjs <concelho>` (por exemplo `vila-nova-de-gaia`). Estes ficheiros são rascunhos e nunca são publicados.
2. **Preenche um bloco por serviço**, com o que encontraste na fonte. Deixa `desconhecido` no que não souberes: é uma resposta válida e honesta.
3. **Confirma.** Abre a fonte oficial e vê se o telefone, a morada e o horário batem certo. Se a fonte for antiga ou ambígua, liga para o serviço.
4. **Copia o bloco para `data/resources/<id>.yaml`.** O `id` usa letras minúsculas e hífenes, e tem de ser igual ao nome do ficheiro (por exemplo `gaia-cantina-social-x`). Depois preenche:
   ```yaml
   sources:
     - url: https://www.exemplo.pt/pagina-do-servico
       title: Página do serviço no site da Câmara
       accessedAt: 2026-12-13
   verification:
     status: verificado
     verifiedAt: 2026-12-13
     verifiedBy: o-teu-pseudonimo
     method: site-oficial # ou telefone, parceiro, presencial
   ```
5. **Abre um PR** com o título `dados: <serviço> (<concelho>)`. O CI valida o ficheiro e mostra os erros em linguagem simples. Antes de aceitar, outra pessoa confirma a fonte.

Os códigos dos concelhos (por exemplo `'1317'` para Vila Nova de Gaia) estão em `data/geo/concelhos.json`. As categorias e os públicos estão em `data/taxonomy.yaml`.

## 4. Rever um registo

Todas as segundas-feiras, um processo automático abre ou atualiza **uma** issue com a etiqueta `manutencao`. Lista:

- os registos com a revisão vencida ou a vencer nos 30 dias seguintes;
- os registos por verificar;
- as ligações que deixaram de funcionar.

Para cada linha:

1. Abre a fonte e confirma os dados.
2. **Se está tudo igual:** atualiza `verifiedAt` e `accessedAt` para a data de hoje. Mais nada.
3. **Se mudou:** corrige, atualiza as datas e explica na descrição do PR o que mudou.
4. **Se não consegues confirmar:** muda `status` para `desatualizado`. O registo sai do site, o que é melhor do que mostrar um número errado.
5. **Se o serviço fechou:** muda para `arquivado`.

Uma ligação partida nem sempre é um erro, porque o site da entidade pode ter estado em baixo. Confirma no browser antes de mudar o registo. A issue fecha sozinha na semana em que não houver nada pendente.

Para marcar uma revisão mais cedo (por exemplo, um apoio que muda em janeiro), acrescenta `nextReviewBy: 2027-01-15` em `verification`.

## 5. Erros reportados por quem usa o site

Os pedidos chegam pelo formulário "Informação errada" no GitHub, ou por email para o contacto do projeto. Para cada um:

1. **Confirma numa fonte oficial.** Um relato não chega para mudar o site. Também não deves dizer à pessoa que ela está enganada sem confirmar.
2. **Corrige com um PR** que refira a issue (`Closes #N`).
3. **Responde na issue** a dizer o que mudou.
4. **Se a issue tiver dados pessoais** (nome, situação, contacto): edita-a para os retirar ou, se for preciso, apaga-a. Explica, sem repetir esses dados, que as issues são públicas.

Se alguém descrever um perigo atual, responde só com o 112 e o 144 e não peças detalhes.

## 6. Prioridades

1. **Linhas nacionais e de emergência** (a cada 3 meses).
2. **Comida e alojamento de urgência** na região piloto: o que alguém procura hoje à noite.
3. **Apoios sociais**, sobretudo em janeiro, quando as regras mudam.
4. **O resto**, por ordem do número de pessoas a quem serve.

## 7. Ajuda

- **Dúvidas sobre o formato:** abre uma issue com a etiqueta `dados`.
- **O CI falhou:** abre os detalhes do teste. A mensagem diz o ficheiro e o problema.
- **Questões de segurança** (por exemplo, uma morada sensível publicada por engano): escreve para o email do projeto, que está em `/.well-known/security.txt`, em vez de abrir uma issue pública. Corrige já e pede ajuda depois.

# Testes manuais — leitores de ecrã e pessoas

Os testes automáticos encontram cerca de um terço dos problemas de acessibilidade. Estes testes têm de ser feitos à mão, antes do lançamento e depois de cada mudança grande. Regista os resultados na tabela do fim.

## 1. Leitores de ecrã

Faz as tarefas da secção 3 com pelo menos estas três combinações:

| Combinação                                           | Como ligar                                                                                        | Teclas e gestos essenciais                                                                             |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **NVDA + Firefox** (Windows, grátis em nvaccess.org) | `Ctrl + Alt + N`                                                                                  | `H` próximo título, `D` próxima região, `Tab` próximo controlo, `Insert + F7` lista de links e títulos |
| **VoiceOver + Safari** (iPhone)                      | Definições › Acessibilidade › VoiceOver, ou triplo clique no botão lateral se estiver configurado | deslizar para a direita (seguinte), duplo toque (ativar), rotor com dois dedos a rodar (títulos)       |
| **TalkBack + Chrome** (Android)                      | Definições › Acessibilidade › TalkBack, ou as duas teclas de volume durante 3 s                   | deslizar para a direita (seguinte), duplo toque (ativar), deslizar para baixo e direita (menu)         |

Em cada página, confirma:

- O título da página é lido logo ao abrir ("Guia Útil — …").
- A ligação "Saltar para o conteúdo" é a primeira e funciona.
- Os botões de emergência são lidos como "Ligar 112" e "Ligar 144" e abrem a chamada.
- O botão "Sair rápido" é lido, e `Esc` duas vezes sai do site (só com teclado).
- A lista de títulos faz sentido sozinha: um `h1`, depois `h2` por secção.
- Os resultados anunciam quantos serviços foram encontrados, sem ser preciso procurar.
- Nas páginas em inglês, os nomes e moradas dos serviços são lidos com pronúncia portuguesa.

## 2. Outras verificações manuais

- **Zoom do browser a 400%** (`Ctrl` e `+`), num portátil: tudo cabe na largura, sem barra horizontal.
- **Letra do sistema no máximo** (Android e iPhone): o texto cresce e nada fica cortado.
- **Modo de alto contraste do Windows** (`Alt + Shift esquerdo + Print Screen`): os botões e o foco veem-se.
- **Controlo por voz** (Voice Access no Android, Controlo por voz no iPhone): dizer "Toca em Ligar 144" funciona.
- **Telemóvel antigo com rede fraca**: a página inicial e a ajuda urgente aparecem em poucos segundos.
- **Sem rede**: depois de uma visita, a página inicial, a ajuda urgente e o questionário abrem.

## 3. Tarefas

Dá a tarefa sem explicar onde clicar. Mede o tempo e anota onde a pessoa hesitou.

1. "Precisas de comer hoje e estás em Vila Nova de Gaia. Encontra onde podes ir." (meta: menos de 30 s até aos resultados)
2. "Uma pessoa idosa vive sozinha e não tem quem a ajude. Encontra a quem ligar."
3. "Estás com medo de alguém em casa. Encontra ajuda e depois sai do site depressa."
4. "Queres saber se tens direito a um apoio para a renda."
5. "És técnica de ação social. Imprime um cartaz para a sala de espera."
6. (Em inglês) "You arrived in Portugal last month and need a place to sleep tonight in Porto."

## 4. Pessoas

Antes do lançamento, pede ajuda a pelo menos:

- **5 pessoas do público** do guia, incluindo pelo menos uma pessoa mais velha, uma que use leitor de ecrã e uma que não fale bem português;
- **3 técnicos de ação social**.

Regras:

- Não guardes nomes nem respostas pessoais: só a tarefa, o tempo, se conseguiu e o que correu mal.
- Pede autorização antes de começar e diz que a pessoa pode parar quando quiser.
- Não peças a ninguém para contar a sua situação real.

## 5. Registo

| Data | Quem testou (pseudónimo) | Combinação ou perfil | Tarefa | Conseguiu? | Tempo | Problemas encontrados | Issue |
| ---- | ------------------------ | -------------------- | ------ | ---------- | ----- | --------------------- | ----- |
|      |                          |                      |        |            |       |                       |       |

# Ponto de situação — 16/12/2026

Para retomar o trabalho no dia seguinte. Atualizar este ficheiro no fim de cada sessão.

## O que está publicado no `main`

| Dados                         | Quantidade | Fonte                                                                                                                     |
| ----------------------------- | ---------: | ------------------------------------------------------------------------------------------------------------------------- |
| Linhas e serviços nacionais   |         12 | sites oficiais (PR #22)                                                                                                   |
| Guias de apoios               |         10 | seg-social.pt, gov.pt, DL 166/2026 (PSU)                                                                                  |
| Documentos comuns             |          4 | gov.pt, SNS24 (PR #32)                                                                                                    |
| Serviços locais Gaia/Porto    |         40 | cm-gaia.pt, cm-porto.pt, AIMA (PR #33)                                                                                    |
| Lojas e Espaços Cidadão       |      1 240 | ARTE, dados.gov.pt, CC BY 4.0 (PR #34), 252 de 308 concelhos                                                              |
| CLAIM (apoio a migrantes)     |        149 | aima.gov.pt/pt/claim (PR #37, substitui #35)                                                                              |
| Área Metropolitana do Porto   |         23 | sites das 15 câmaras (PR #36)                                                                                             |
| CPCJ                          |        309 | cndcj.gov.pt/onde-estao (PR #39), com as 6 anteriores cobre os 308 concelhos                                              |
| Segurança Social              |        327 | seg-social.pt, Canal Presencial, com horários; 306 de 308 concelhos                                                       |
| Distrito de Lisboa            |         88 | sites das câmaras e da Santa Casa de Lisboa, 16 concelhos                                                                 |
| Distrito de Setúbal           |         55 | sites das 13 câmaras; GIP das listas do IEFP                                                                              |
| Distrito de Braga             |         29 | sites de 11 das 14 câmaras                                                                                                |
| Interior do distrito do Porto |         19 | sites de 5 das 7 câmaras; rede Unidas da CIM do Tâmega e Sousa                                                            |
| Distrito de Aveiro            |         30 | sites de 15 das 19 câmaras; mais 5 CLAIM que já existiam ganharam telefone                                                |
| Distrito de Coimbra           |         28 | sites de 16 das 17 câmaras; guia da CIM da Região de Coimbra; mais 4 CLAIM com telefone                                   |
| Distrito de Leiria            |         33 | sites das 16 câmaras; Associação Mulher Século XXI; APEPI; mais 5 CLAIM com telefone                                      |
| Distrito de Santarém          |         52 | sites das 21 câmaras; folhetos da CIM do Médio Tejo; mais 6 CLAIM com telefone                                            |
| Distrito de Castelo Branco    |         33 | sites das câmaras; guia de recursos de Castelo Branco (junho de 2026); mais 3 CLAIM com telefone                          |
| Distrito da Guarda            |         29 | sites das 14 câmaras; CFAD; Cáritas da Guarda; mais 2 CLAIM com telefone                                                  |
| Distrito de Viseu             |         43 | sites de 23 das 24 câmaras; NAVVD; Cáritas de Lamego; mais 3 CLAIM com telefone                                           |
| Distrito de Vila Real         |         35 | sites das 14 câmaras; Ministério Público (contactos da RIVD); Cáritas de Vila Real                                        |
| Distrito de Bragança          |         32 | sites das 12 câmaras; ASMAB (apoio a vítimas, refeitório); Cáritas de Bragança-Miranda                                    |
| Distrito de Viana do Castelo  |         32 | sites das 10 câmaras; GAF; Centro Social e Cultural de Vila Praia de Âncora                                               |
| Distrito de Portalegre        |         36 | sites das 15 câmaras; APAV; Cáritas de Portalegre; guias do Município de Marvão e do Ministério Público                   |
| Distrito de Évora             |         45 | sites das 14 câmaras; Cáritas de Évora; Habévora; guia de recursos de Vila Viçosa                                         |
| Distrito de Beja              |         51 | sites de 12 das 14 câmaras; Esdime (Gabinete VERA); guia de recursos de Moura (maio de 2026); mais 1 CLAIM com telefone   |
| Distrito de Faro              |         72 | sites de 13 das 16 câmaras; APAV; GATO; GRATO; mais 7 CLAIM com telefone                                                  |
| Madeira e Porto Santo         |         68 | sites de 10 das 11 câmaras; guia de recursos de Câmara de Lobos (maio de 2024); IEM (22 Polos de Emprego); IHM; CASA; AMI |
| Açores                        |         78 | sites de 18 das 19 câmaras; APAV; UMAR Açores; Novo Dia; ARRISCA; Misericórdias de Angra, Horta e Ribeira Grande; AMI     |
| Serviços de emprego (IEFP)    |         82 | iefp.pt, uma página por serviço                                                                                           |
| GIP (continente)              |        300 | listas do IEFP, uma por região; com os 31 anteriores são os 331 das listas                                                |

Código: os cartões de resultados e o índice de pesquisa estão divididos em parte nacional (no
pré-cache, 206,6 KB de 250 KB) e parte local (um só ficheiro igual para todos, descarregado na
primeira utilização). Ver ADR 003, secção "Cartões locais num ficheiro à parte".

## Próximos passos (por ordem)

**Falhas conhecidas: ficam de fora** (decidido a 16/12/2026). Os serviços em falta nas listas acima, por o site
não abrir, recusar leitura automática ou não ter contactos oficiais, não entram no guia nem travam o
lançamento. As notas "voltar a tentar" ficam só como registo.

1. **Redes nacionais: feitas** (CPCJ, Segurança Social, IEFP, GIP). Ficou por fazer:
   - GIP: as listas não têm horários. Só 213 dos 278 concelhos do continente têm GIP.
     Não há lista para a Madeira e os Açores nessa página.
   - GIP sem telefone: Felgueiras (o número da lista está errado). Sousel ficou só com os telemóveis,
     pela mesma razão. Perafita e Lavra têm o mesmo telefone na lista: confirmar.
   - Loures, Mafra, Torres Vedras, Vialonga, Sintra, Póvoa de Varzim e Algés: a lista do IEFP e o
     site da câmara não dizem o mesmo. As diferenças estão nas `notes` de cada registo.
   - Faltam os GIP Inclusivos e os GIP Imigrantes, que têm listas próprias na mesma página.
   - Alcochete e Mesão Frio não têm balcão na lista da Segurança Social.
   - Cada serviço do IEFP serve vários concelhos, mas a página não os lista em texto. Por agora, cada
     registo só aparece no concelho onde fica.
   - Os Espaços Cidadão atendem sem marcação, segundo o guia do gov.pt; os registos ainda dizem que
     pode ser preciso marcar.
2. **Distrito de Lisboa: feito**, com falhas conhecidas:
   - Alenquer: a página do atendimento social não tem telefone nem morada.
   - Odivelas: a página não fala do SAAS; o contacto de apoio à vítima é de 2018 e ficou de fora.
   - Cadaval: a página do SAAS da Misericórdia é de 2023 e ficou de fora.
   - Falta o apoio alimentar na maioria dos concelhos.
3. **Distrito de Setúbal: feito**, com falhas conhecidas:
   - Almada: o site não tem página do SAAS com contactos; ficou a Linha Almada Próxima.
   - Alcochete e Sines: a lista do IEFP não tem GIP nestes concelhos.
   - Barreiro: a página das Lojas Comunitárias não tem contactos.
   - Sesimbra: o guia de recursos (cantinas, apoio alimentar) não tem data e ficou de fora.
   - Santiago do Cacém: o horário do SAAS vem de um PDF sem data. Confirmar por telefone.
   - Seixal: a página das cantinas não tem data e a da equipa de rua é de 2017.
   - Falta o apoio alimentar em todos os concelhos, menos Montijo e Seixal.
4. **Distrito de Braga: feito**, com falhas conhecidas:
   - Celorico de Basto: o site pede uma verificação de acesso. Ver à mão, num browser.
   - Amares e Terras de Bouro: os sites só têm o contacto geral da câmara, sem página do SAAS.
   - Braga: a página do atendimento social é antiga (fala do plano 2016-2021) e o SAAS ficou de fora.
     A página das cantinas sociais tem a lista numa imagem. O site da Bragahabit não abre.
   - Cabeceiras de Basto: há SAAS (Carta Social 2025-2029), mas só com o contacto geral da câmara.
   - Vieira do Minho: só há contacto do Radar Social.
   - Esposende: duas páginas dão moradas diferentes para o Espaço Bem Me Querem; ficou sem morada. O
     horário da Loja Social é de 2016 e ficou de fora.
   - Famalicão: falta confirmar o que faz a PSI-ON (apoio a vítimas).
   - Falta o apoio alimentar em quase todos os concelhos.
5. **Interior do distrito do Porto: feito**, com falhas conhecidas:
   - Baião e Felgueiras: os sites pedem uma verificação de acesso. Ver à mão, num browser. Por agora só
     têm a rede Unidas (apoio a vítimas).
   - Lousada: o site não tem página do SAAS; ficou o contacto geral da ação social.
   - Marco de Canaveses: a página do SAAS é de 2023. O CLAIM só tem o contacto geral da câmara e ficou
     de fora.
   - Penafiel: falta o contacto direto do Gabinete Janela Aberta (apoio a vítimas); a Unidas cobre.
   - A Unidas também cobre Celorico de Basto, Castelo de Paiva, Cinfães e Resende.
6. **Distrito de Aveiro: feito**, com falhas conhecidas:
   - Ovar: o endereço do site da câmara não responde (não existe no DNS a 15/12). Falta o SAAS.
   - Estarreja e Castelo de Paiva: os sites não têm página do SAAS; ficou o contacto da ação social.
   - São João da Madeira: falta o contacto do SAAS e da cantina social (Misericórdia). Há o Radar Social.
   - Murtosa: o horário do SAAS é uma imagem com telemóveis ao lado do nome das técnicas. Ficou só o
     contacto geral da câmara.
   - Águeda: os locais do SAAS estão numa imagem, lida à mão.
   - Espinho, Santa Maria da Feira e Vale de Cambra: já tinham a ação social. Nada de novo foi
     acrescentado.
7. **Distrito de Coimbra: feito**, com falhas conhecidas:
   - Coimbra (cidade): o site cm-coimbra.pt recusa acessos automáticos. Faltam o SAAS, o apoio a vítimas
     (APAV) e o apoio a pessoas em situação de sem-abrigo. Ver à mão, num browser, os guias de recursos
     da câmara.
   - Penela e Vila Nova de Poiares: só há o contacto geral da câmara.
   - Miranda do Corvo, Oliveira do Hospital e Tábua: os sites não têm página do SAAS; ficou a ação social.
   - Cantanhede: a lista de contactos é de 2020; o telefone também está no rodapé atual do site.
   - Lousã: o email do SAAS na página tem um "ç" e pode estar errado; ficou de fora.
8. **Distrito de Leiria: feito**, com falhas conhecidas:
   - Castanheira de Pera e Marinha Grande: só há o contacto geral da câmara.
   - Pedrógão Grande: o SAAS só tem horário; o telefone é o geral da câmara.
   - Caldas da Rainha: o site não tem página do gabinete de apoio à vítima.
   - Alcobaça: sem página do SAAS; ficou a ação social, com os contactos da lista geral.
   - Figueiró dos Vinhos: o Radar Social ficou de fora, porque a página diz que acabava em 31/03/2026.
   - CLAIM de Alcobaça, Castanheira de Pera, Marinha Grande e Pombal: continuam só com email.
9. **Distrito de Santarém: feito**, com falhas conhecidas:
   - Alpiarça e Constância: só há o contacto geral da câmara.
   - Almeirim, Alpiarça, Chamusca e Rio Maior: não encontrámos página de apoio à vítima.
   - Espaços M de Constância, Mação e Tomar e RAP: os contactos vêm de folhetos de 2024 da CIM do
     Médio Tejo. O projeto que os paga acaba em 31/12/2026: **confirmar em janeiro de 2027**.
   - Coruche: o email da ação social aparece com "ç" no site e ficou de fora.
   - Benavente: os emails são de pessoas e ficaram de fora.
   - Radar Social (vários concelhos): ficou de fora. Em Alpiarça acabou em 31/03/2026 e, nos outros,
     não há confirmação de que continue.
   - CLAIM de Abrantes, Alcanena, Almeirim, Alpiarça e Coruche: continuam só com email.
10. **Distrito de Castelo Branco: feito**, com falhas conhecidas:
    - Proença-a-Nova: o site da câmara não carrega os conteúdos. Só tem o apoio regional a vítimas;
      falta a ação social.
    - Belmonte, Covilhã, Idanha-a-Nova e Oleiros: só há o contacto geral da câmara.
    - Covilhã: os horários dos gabinetes nos bairros são de um programa antigo e ficaram de fora.
    - Apoio a vítimas da Beira Baixa: o projeto que o paga acaba em 31/12/2026:
      **confirmar em janeiro de 2027**.
    - Radar Social (vários concelhos) e CLDS: ficaram de fora, por serem projetos temporários.
    - CLAIM de Belmonte e da Covilhã (dois): continuam só com email.
11. **Distrito da Guarda: feito**, com falhas conhecidas:
    - Guarda: a página de ação social da câmara está vazia (site em atualização). Só há o contacto
      geral.
    - Gouveia e Manteigas: só há o contacto geral da câmara. A Loja Social de Gouveia não tem morada
      nem horário no site.
    - Apoio a vítimas (CFAD, os 14 concelhos): é um projeto financiado e não encontrámos a data do fim:
      **confirmar em janeiro de 2027**. O site não publica o horário.
    - Seia: a equipa de apoio a vítimas do Elo Comum e a loja Entrelaços não têm contactos no site.
    - Trancoso: o guia de 2026 tem um contacto local de apoio a vítimas, de uma fase anterior do
      projeto. Ficou de fora.
    - Radar Social (vários concelhos) e CLDS: ficaram de fora, por serem projetos temporários.
    - CLAIM de Fornos de Algodres, Guarda, Pinhel e Vila Nova de Foz Côa: continuam só com email.
12. **Distrito de Viseu: feito**, com falhas conhecidas:
    - Oliveira de Frades: o site da câmara não abre (erro 503). O único registo novo é o de apoio a vítimas:
      **voltar a tentar**.
    - Cinfães, Carregal do Sal e Mangualde: só há o contacto geral da câmara.
    - Sátão e Sernancelhe: o atendimento social só tem o número geral da câmara.
    - Apoio a vítimas (NAVVD, 22 concelhos): o financiamento acaba a 31/12/2026, por isso
      **confirmar em janeiro de 2027**. O site da entidade não tem HTTPS válido, e a fonte é a página
      da Câmara de Castro Daire. Cinfães e Resende já têm a rede Unidas.
    - Cáritas de Viseu: o certificado do site não é válido. Ficou de fora.
    - Lojas sociais de Castro Daire, Moimenta da Beira, Nelas e Vila Nova de Paiva: sem morada ou
      horário no site.
    - Radar Social (vários concelhos), CLDS e balcões móveis: ficaram de fora, por serem projetos
      temporários.
    - CLAIM de Carregal do Sal, Mangualde, Nelas, São Pedro do Sul, Tondela e Vouzela: continuam só
      com email.
13. **Distrito de Vila Real: feito**, com falhas conhecidas:
    - Boticas: só há o contacto geral da câmara. Em Alijó, Chaves, Montalegre, Ribeira de Pena,
      Valpaços e Vila Real, a ação social só tem o número geral da câmara.
    - Apoio a vítimas: a APAV de Vila Real e a Cruz Vermelha de Chaves estão nos 14 concelhos, porque o
      Ministério Público e a Câmara de Chaves as indicam como estruturas do distrito. Não encontrámos
      a data do fim do financiamento da Cruz Vermelha: **confirmar em janeiro de 2027**.
    - Equipa móvel da APAV no Douro (Alijó e Sabrosa): ficou de fora. As páginas das câmaras falam de
      um projeto do Portugal 2020, que pode já ter acabado.
    - Loja Social de Mesão Frio e Banco de Recursos de Vila Pouca de Aguiar: sem morada no site.
    - Radar Social (vários concelhos) e CLDS: ficaram de fora, por serem projetos temporários.
    - CLAIM de Chaves (ADRAT): continua só com email.
14. **Distrito de Bragança: feito**, com falhas conhecidas:
    - Freixo de Espada à Cinta e Vila Flor: só há o contacto geral da câmara. Em Bragança, Carrazeda de
      Ansiães, Miranda do Douro, Mogadouro, Vimioso e Vinhais, a ação social só tem o telefone geral.
    - Apoio a vítimas: os 4 registos (ASMAB, Carrazeda, Miranda do Douro e GIAV de Mirandela) não dizem
      até quando há financiamento: **confirmar em janeiro de 2027**. As fontes dão horários diferentes
      para o núcleo de Bragança. A cobertura do GIAV nos 3 concelhos vem de uma página de 2021.
    - Alojamento de emergência da ASMAB: ficou de fora, por ser uma casa de acolhimento.
    - Refeitório Social de Bragança: sem morada nem horário no site.
    - Torre de Moncorvo, "Cento e 12 Social": ficou de fora, por a página não dizer se ainda funciona.
    - Radar Social e CLDS (vários concelhos): ficaram de fora, por serem projetos temporários.
    - CLAIM de Alfândega da Fé, Carrazeda de Ansiães e Macedo de Cavaleiros: continuam só com email e
      morada.
15. **Distrito de Viana do Castelo: feito**, com falhas conhecidas:
    - Melgaço, Paredes de Coura, Ponte de Lima e Viana do Castelo: a ação social só tem o contacto
      geral da câmara. Em Caminha, os telefones diretos estão no nome de técnicas: ficou o geral.
    - Apoio a vítimas: os 3 registos (GAF e Centro Social e Cultural de Vila Praia de Âncora) não dizem
      até quando há financiamento: **confirmar em janeiro de 2027**.
    - Comunidade de Inserção do GAF: ficou de fora, por ser alojamento a que só se chega encaminhado
      por outro serviço.
    - Loja Social de Ponte de Lima: sem morada nem telefone próprios no site.
    - Cantina Social de Vila Praia de Âncora: a página não tem data. Confirmar o horário por telefone.
    - Banco de Ajudas Técnicas de Vila Praia de Âncora: página vazia.
    - Radar Social e CLDS (vários concelhos): ficaram de fora, por serem projetos temporários.
    - CLAIM da Cáritas de Viana do Castelo: continua só com email e morada.
16. **Distrito de Portalegre: feito**, com falhas conhecidas:
    - Campo Maior, Castelo de Vide, Elvas, Gavião, Nisa, Ponte de Sor, Portalegre e Sousel: a ação
      social só tem o contacto geral da câmara. Em Portalegre, a parte da página com o local, o
      horário e os contactos do SAAS está vazia.
    - SAAS de Elvas: a página diz Praça da República, o regulamento de 2025 diz Paços do Concelho.
      Ficou a morada da página. Confirmar por telefone.
    - Apoio a vítimas: os 2 registos (APAV e Cruz Vermelha) não dizem até quando há financiamento:
      **confirmar em janeiro de 2027**. Na Cruz Vermelha, as fontes dão dois telefones fixos
      diferentes: ficou só o telemóvel, igual nas duas.
    - Apoio psicológico e linha direta da ação social de Gavião: ficaram de fora, por terem números
      diferentes na mesma página ou no nome de uma pessoa.
    - Loja Social de Sousel: o código postal no site não está completo, por isso a morada só aparece
      no texto.
    - Roupeiro Social de Avis e Loja Social de Portalegre: páginas antigas. Confirmar por telefone.
    - Radar Social e CLDS (vários concelhos): ficaram de fora, por serem projetos temporários.
    - CLAIM de Elvas e da Cáritas de Portalegre: continuam só com email e morada.
17. **Distrito de Évora: feito**, com falhas conhecidas:
    - Alandroal, Arraiolos, Borba, Mora, Mourão, Portel e Redondo: a ação social só tem o contacto
      geral da câmara. Em Borba, o email próprio está no nome de uma técnica: ficou o geral.
    - Apoio a vítimas: os 2 registos (Cáritas de Évora e Associação Ser Mulher) não dizem até quando há
      financiamento e vêm de um cartaz de 2022: **confirmar em janeiro de 2027**. Fora de Évora e de
      Reguengos de Monsaraz, não há no site das câmaras um contacto local para vítimas.
    - Vila Viçosa: a página e o folheto do SAAS dão horas de fecho diferentes. Ficou só a hora de
      abertura e o telefone para marcar.
    - Cruz Vermelha (Évora, Estremoz, Redondo, Santiago Maior): o site só dá contactos, sem dizer que
      apoio social há em cada uma.
    - Centro de atendimento para pessoas com deficiência de Montemor-o-Novo: página de 2022, sem
      horário no registo. Confirmar por telefone.
    - Candidaturas ao Programa de Melhoramento das Condições de Habitabilidade de Évora: a página fala
      só de 2019, por isso ficou de fora.
    - Banco Alimentar de Évora: ficou de fora, por apoiar instituições e não pessoas diretamente.
    - Radar Social e CLDS (vários concelhos): ficaram de fora, por serem projetos temporários.
18. **Distrito de Beja: feito**, com falhas conhecidas:
    - Aljustrel e Ourique: a 16/12/2026, os sites das câmaras mostram uma página de intrusos (ver "Sites
      comprometidos"). Nada foi recolhido deles. Só têm o apoio a vítimas (Gabinete VERA); falta a ação
      social: **voltar a tentar**.
    - Almodôvar, Alvito, Castro Verde, Cuba, Ferreira do Alentejo e Mértola: a ação social só tem o
      contacto geral da câmara.
    - Beja (cidade): o site não diz onde é o SAAS nem dá o telefone da ação social; ficou o geral. O site
      da Cáritas de Beja não abre. O contacto do Núcleo de Atendimento à Vítima (NAV) que encontrámos é
      de 2011 e ficou de fora.
    - Apoio a vítimas: os registos do Gabinete VERA, da Moura Salúquia e do GAVA de Odemira não dizem até
      quando há financiamento: **confirmar em janeiro de 2027**.
    - Moura: os contactos vêm do guia de recursos de maio de 2026, sem horários. A casa abrigo ficou de
      fora.
    - Serpa: o apoio a obras em casa (PMARCHS) é de 2008 e ficou de fora. A entrega de alimentos da
      Misericórdia não tem contactos no site.
    - Cuba: as candidaturas ao Cartão Social de 2026 acabaram a 4 de dezembro. Rever quando reabrirem.
    - Radar Social e CLDS (vários concelhos): ficaram de fora, por serem projetos temporários.
    - CLAIM de Beja, Odemira e Serpa: continuam só com email e morada.
19. **Distrito de Faro: feito**, com falhas conhecidas:
    - Castro Marim, São Brás de Alportel e Tavira: a 16/12/2026, os sites das câmaras mostram uma página
      de intrusos (ver "Sites comprometidos"). Nada foi recolhido deles. Só têm o apoio a vítimas da
      APAV; falta a ação social: **voltar a tentar**.
    - Alcoutim, Aljezur e Vila Real de Santo António: a ação social só tem o contacto geral da câmara.
      As páginas de Aljezur são de 2019 e 2020. Vila do Bispo tem email próprio, mas o telefone é o geral.
    - APAV: os dias vêm da lista oficial. Nos sete concelhos sem telefone próprio, o telefone e o email
      são os da APAV Algarve, que estão na página da Câmara de Olhão.
    - GAVA (Lagos, Aljezur, Monchique e Vila do Bispo): falta saber os dias em cada concelho e até
      quando há financiamento: **confirmar em janeiro de 2027**.
    - CLAIM de Lagoa e Espaços Cidadão de Ferragudo e Porches: estavam em Lagoa dos Açores; passaram
      para Lagoa do Algarve.
    - CLAIM de Loulé: a morada da lista da AIMA é diferente da que está no site da câmara; ficou a da
      câmara. CLAIM de Portimão: continua só com email e morada.
    - Portimão: os centros comunitários só têm telefone, sem dizer o que fazem; ficaram de fora.
    - Lagoa: o apoio da DECO (2015) não tem data recente e ficou de fora. O aviso de pessoas sem-abrigo
      é só por formulário.
    - Refood: as páginas de Faro e Almancil dão erro e as outras não mostram o email; ficaram de fora.
      Faltam também os contactos do MAPS e da Cáritas do Algarve (sites não abrem).
    - Banco Alimentar do Algarve: entrega às instituições, não diretamente às pessoas; ficou de fora.
    - Radar Social e CLDS (vários concelhos): ficaram de fora, por serem projetos temporários.
20. **Madeira e Porto Santo: feito** (11 concelhos), com falhas conhecidas:
    - Câmara de Lobos: o site da câmara não está no DNS. Os contactos vêm do Guia de Recursos da câmara,
      de maio de 2024, publicado pela EAPN: **voltar a confirmar em janeiro de 2027**.
    - Polos de Emprego (22): são a rede do Instituto de Emprego da Madeira, como os GIP no continente. Os
      contactos estão no mapa da página do IEM, que não diz os dias da semana. As autorizações são anuais,
      a partir de 1 de janeiro: **rever em janeiro de 2027**. O do Porto Santo está fechado até 4/1/2027, o
      de São Vicente está fechado sem data e o da IHM devia ter reaberto em outubro de 2026. Está aberta
      uma candidatura para um novo polo em Santa Maria Maior (Funchal).
    - Apoio a vítimas: o telefone da equipa regional é o do site oficial da Madeira (300 084 135). A
      página do Porto Moniz e documentos antigos têm outro (291 205 135). Não há gabinete da APAV na
      Madeira na lista de contactos da APAV.
    - Porto Moniz, Ponta do Sol, Santana e São Vicente: a ação social só tem o contacto geral da câmara.
    - Machico: a fonte não tem código postal; a morada está em "como aceder".
    - Faltam a Cáritas do Funchal (site não abre) e a Associação Protetora dos Pobres (sem contactos num
      site oficial). Faltam também o Balcão da Inclusão e o apoio a dependências.
    - Banco Alimentar da Madeira: entrega às instituições, não diretamente às pessoas; ficou de fora.
    - Atenção aos nomes repetidos: cm-calheta.pt é a Calheta dos Açores; a da Madeira é cmcalheta.pt.
      saovicente.pt é a freguesia de Lisboa.
21. **Açores: feito** (19 concelhos), com falhas conhecidas:
    - Emprego: `azores.gov.pt` bloqueia a leitura automática, por isso faltam os Centros de Qualificação e
      Emprego e os apoios do Governo Regional (habitação, «Famílias com Futuro»). **Ver à mão num browser**:
      emprego.azores.gov.pt/contactos.
    - Cáritas dos Açores (6 ilhas): ficaram de fora, porque acores.caritas.pt está num dos domínios da lista
      de sites comprometidos. Recolher quando o domínio for confirmado. A página tem erros no telefone da
      Graciosa e no email do Corvo.
    - Horta: o site da câmara não tem página de ação social, por isso não há registo da câmara. Faltam
      confirmar os programas «Faial Habita» e «Faial Reabilita».
    - Vila do Porto: a página de cada apoio está "em atualização"; há um só registo, com o contacto geral.
    - Santa Cruz da Graciosa: a página fala de apoios sociais, mas não diz quais.
    - Várias câmaras só têm o contacto geral (dito nas notas de cada registo).
    - UMAR na Ribeira Grande: as duas páginas da UMAR têm telefones diferentes, ambos da câmara. O registo
      de São Miguel tem só o telefone da sede.
    - APAV: os gabinetes do DIAP dos Açores abriram em outubro de 2026.
    - Centros de acolhimento da Novo Dia: ficaram de fora; o contacto é o da equipa de rua.
    - Faltam a Misericórdia da Praia da Vitória (site em construção), as de Ponta Delgada e das outras
      ilhas, a Kairós, a APADIF e a Cruz Vermelha (sem contactos num site oficial legível).
    - O guia de recursos para pessoas idosas da Segurança Social dos Açores é de 2017: não foi usado.
    - Bancos Alimentares de São Miguel e da Terceira: entregam às instituições; ficaram de fora.
22. **Depois de 31/12/2026**: pôr o guia do RSI como `desatualizado`; rever as tarifas sociais da
    água e o aviso do subsídio social de desemprego.
23. **15/01/2027**: rever o guia da PSU (página do serviço, canal de pedido, documentos).
24. **15/03/2027**: rever todos os GIP. As autorizações atuais acabam até 30/06/2027 e o IEFP está a
    escolher uma nova rede (candidaturas de 19/11 a 18/12/2026). Moradas e contactos podem mudar.
25. **Site publicado a 16/12/2026** em https://dar-a-mao.pt (Vercel; domínio na Amen; `www` redireciona).
    Cada merge na `main` fica logo publicado. Falta, antes de divulgar: testes manuais com leitores de
    ecrã e pessoas reais (`docs/testes-manuais.md`).

## Sites sem confiança (decidido a 16/12/2026)

A 16/12, vários domínios de câmaras e associações mostravam uma página de intrusos. Nesse mesmo dia voltaram
a mostrar os sites próprios, mas continuam com os servidores de nomes `host-redirect.com`, os mesmos de
quando foram desviados, e dois deles (cm-cartaxo.pt e cm-marvao.pt) têm o certificado inválido. O dono do
projeto decidiu: **o que não é seguro fica fora do guia.**

- Domínios: aaum.pt, adrat.pt, caritas.pt, caritasbraganca.pt, caritasportalegre.pt, caritasvilareal.pt,
  cm-camaradelobos.pt, cm-cartaxo.pt, cm-castromarim.pt, cm-felgueiras.pt, cm-fronteira.pt, cm-lousada.pt,
  cm-marvao.pt, cm-moncorvo.pt, cm-ourique.pt, cm-penamacor.pt, cm-sbras.pt, cm-tavira.pt, cm-vagos.pt,
  cmpr.pt, fbb.pt, fundacaocidadedelisboa.pt, moncao.pt, mun-aljustrel.pt, mun-sines.pt,
  torredemoncorvo.pt, uf-gvj.pt, ufopac.pt.
- **Apagados: 22 registos** que só tinham fontes nestes domínios: Cartaxo (3), Fronteira (2), Lousada (3),
  Marvão (4), Monção, Penamacor, Torre de Moncorvo, Vagos (2) e as Cáritas de Bragança, Guarda, Lamego,
  Portalegre e Vila Real.
- **Mantidos: 19 registos** com contactos de outra fonte oficial (IEFP, AIMA, outras câmaras). Saíram só os
  emails, ligações e fontes destes domínios. Ficaram só com a morada: 4 CLAIM (ADRAT em Chaves, Fundação
  Cidade de Lisboa, São Brás de Alportel, Tavira) e o GIP de Felgueiras.
- Não recolher dados destes domínios. Os registos apagados estão no histórico do git, se um dia voltarem a
  ser de confiança.
- Os números da tabela "O que está publicado" são os da recolha; não descontam estes 22 registos.

## A vigiar: tamanho dos ficheiros

- `/d/cartoes-locais.json` tem 246,3 KB comprimidos a 16/12 (3 348 recursos). O limite é 300 KB e é
  verificado no CI. Ver ADR 003. O formato passou a guardar uma só vez os textos repetidos: menos 43 KB
  com os mesmos cartões. Todas as regiões estão recolhidas; restam cerca de 53 KB.
- O pré-cache está em 231,3 KB de 250 KB. Cresce com as listas de concelhos das páginas de cada
  necessidade e para quando todos os concelhos estiverem listados.

## Como repetir a recolha

- **CPCJ:** o mapa carrega um JSON público (recurso `locations` da página `onde-estao`).
- **Segurança Social:** a lista só aparece num browser; o horário está em "Mostrar mais".
- **GIP:** o IEFP publica uma lista em PDF por região, com morada, telefone e email de cada gabinete.
  As ligações estão em iefp.pt/gabinetes-de-insercao-profissional, em "Rede GIP" (a página só abre num
  browser). Ao extrair o texto do PDF, as colunas saem trocadas: usar a posição das palavras e as
  linhas da tabela, ou ler as páginas como imagem.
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

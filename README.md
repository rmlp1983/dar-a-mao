# Dar a Mão — Guia de apoios sociais e recursos de emergência

> "Diz-nos o que precisas e onde estás. Em menos de 30 segundos mostramos-te a quem ligar, onde ir e que documentos levar."

Site estático, gratuito, rápido e acessível, para pessoas em Portugal em situação de vulnerabilidade: crise habitacional, pobreza alimentar, violência, sofrimento psicológico, isolamento, situação de sem-abrigo e migrantes recém-chegados.

**Se estás em perigo agora, liga 112.** Linha Nacional de Emergência Social: **144** (24 h, gratuita).

## Princípios

- Os contactos de emergência estão sempre visíveis e não dependem de JavaScript.
- Zero dados pessoais: sem contas, cookies, rastreadores ou recursos de terceiros.
- Discrição: nome neutro no separador, saída rápida, nada sensível no URL.
- Informação fiável e datada: cada recurso tem fonte oficial e data de verificação. Nada por verificar é publicado.
- Rápido em qualquer rede, funciona offline, WCAG 2.2 AA.

## Estado

MVP pronto para publicar: falta a revisão dos dados reais e os testes com pessoas ([relatório de qualidade](docs/relatorio-qualidade.md)). Ver [docs/plano.md](docs/plano.md) e as [issues](https://github.com/rmlp1983/dar-a-mao/issues).

## Documentação

- [Plano por fases](docs/plano.md)
- Decisões de arquitetura: [docs/adr](docs/adr)
- [Publicar na Vercel e ligar um domínio](docs/deploy-vercel.md)
- [Guia para quem cuida dos dados](CONTRIBUTING-conteudos.md)
- [Relatório de qualidade](docs/relatorio-qualidade.md) e [testes manuais](docs/testes-manuais.md)
- [Kit de divulgação](docs/divulgacao.md)

## Correr localmente

Requisitos: Node.js 22.23 ou mais recente (o CI usa a versão em `.nvmrc`).

```sh
npm install
npm run dev        # servidor de desenvolvimento em http://localhost:4321
npm run verify     # tudo o que o CI corre: lint, tipos, testes, build, orçamentos, E2E e axe
```

Outros comandos: `npm run build`, `npm run preview`, `npm test` (unitários), `npm run test:e2e` (Playwright; na primeira vez corre `npx playwright install chromium`), `npm run budgets` (orçamentos de performance e verificações de CSP).

## Publicar

Alojado na Vercel. Ver [docs/deploy-vercel.md](docs/deploy-vercel.md).

## Aviso

Este site é informativo e não substitui os serviços oficiais. Não tem afiliação a entidades públicas.

## Licença

- Código: [MIT](LICENSE).
- Conteúdos (pasta `data/` e os textos das páginas): [CC BY-SA 4.0](LICENSE-CONTENT) (Creative Commons Atribuição-CompartilhaIgual 4.0 Internacional).

Contributos: ficam com as mesmas licenças (ver [`CONTRIBUTING-conteudos.md`](CONTRIBUTING-conteudos.md)).

Dados de terceiros: a lista de concelhos vem da Carta Administrativa Oficial de Portugal (CAOP 2025), da Direção-Geral do Território (`data/geo/concelhos.json`). As Lojas do Cidadão e os Espaços Cidadão vêm do conjunto de dados abertos "Pontos de Atendimento de Serviços Públicos" da ARTE, em [dados.gov.pt](https://dados.gov.pt/datasets/pontos-de-atendimento-de-servicos-publicos), com a licença CC BY 4.0.

Responsável: [Ricardo Pereira](https://www.linkedin.com/in/ricardo-pereira-03385914a/) (rmlpsoftware@gmail.com).

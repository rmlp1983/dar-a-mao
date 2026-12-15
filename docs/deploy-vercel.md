# Publicar na Vercel

O site é 100 % estático. A Vercel publica a pasta `dist/` a cada push na `main` e cria uma pré-visualização para cada pull request. Ver [ADR 005](adr/005-alojamento-vercel.md).

## 1. Ligar o repositório (uma vez)

1. Entra em <https://vercel.com/new> com a tua conta.
2. Em **Import Git Repository**, escolhe `rmlp1983/dar-a-mao`. Se não aparecer, carrega em **Adjust GitHub App Permissions** e dá acesso só a este repositório.
3. A Vercel deteta o **Astro**. Confirma:
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: deixar o padrão
4. **Não** adiciones variáveis de ambiente: o site não tem segredos.
5. Carrega em **Deploy**.

As definições de build e os cabeçalhos de segurança já estão em [`vercel.json`](../vercel.json).

## 2. Desligar o que recolhe dados ou injeta scripts (obrigatório)

Em **Project → Settings**:

- **Analytics → Web Analytics**: desligado.
- **Speed Insights**: desligado.
- **General → Vercel Toolbar**: desligado em Preview e em Production (a barra injeta scripts de terceiros e parte a CSP).
- **Deployment Protection**: podes manter a proteção nas pré-visualizações. A produção fica pública.

⚠ Privacidade: estes serviços contradizem a promessa "não recolhemos dados" (ADR 004).

## 3. Antes do primeiro deploy de produção

- O email de contacto em [`src/config/site.ts`](../src/config/site.ts) já é o do projeto. Se algum valor voltar a ter `TODO-`, o build de **produção** falha de propósito. As pré-visualizações só mostram um aviso.
- O `site` em [`astro.config.mjs`](../astro.config.mjs) já é o endereço final, `https://dar-a-mao.pt`. Liga este domínio ao projeto na Vercel (secção 5).

## 4. Verificar os cabeçalhos

```sh
curl -sI https://dar-a-mao.pt/ | grep -iE "content-security-policy|strict-transport|x-content-type|referrer-policy|permissions-policy|x-frame"
```

Abre também o site no Chrome com as DevTools e confirma que a consola não mostra erros de CSP.

## 5. Domínio próprio: dar-a-mao.pt

O endereço do projeto é `dar-a-mao.pt`. Um `.pt` compra-se num registrador acreditado pela DNS.PT (cerca de 10 a 20 € por ano). Depois, junta o domínio ao projeto na Vercel (Settings › Domains) e segue as instruções de DNS que ela mostra.

**Privacidade:** no registo do domínio, pede a ocultação dos dados do titular (WHOIS). Num domínio de um projeto sobre violência e crise, o teu nome e a tua morada não devem ficar públicos.

1. **Escolhe um nome neutro e curto.** Aparece no histórico do browser, por isso deve ser discreto, como o título "Guia Útil" (ver ADR 002).
2. **Liga o domínio na Vercel:** em **Settings → Domains → Add**, escreve o domínio e segue as instruções de DNS:
   - domínio raiz: um registo `A` para o IP indicado pela Vercel;
   - `www`: um `CNAME` para `cname.vercel-dns.com`.
     Escolhe uma das duas formas como principal; a outra redireciona para ela. A Vercel emite o certificado HTTPS sozinha.
3. **Atualiza o código num PR.** Muda `site` em [`astro.config.mjs`](../astro.config.mjs) para o domínio novo, e com isso mudam também os URLs canónicos, o `security.txt` e os QR dos cartazes. Atualiza o domínio no [kit de divulgação](divulgacao.md). O workflow semanal deixa de ignorar o domínio antigo quando o retirares de `.github/workflows/weekly.yml`.
4. **Volta a verificar o domínio no workflow semanal:** retira a linha `--exclude` de `dar-a-mao.pt` de `.github/workflows/weekly.yml`.
5. **Verifica** os cabeçalhos com o comando da secção 4 e abre `https://<domínio>/.well-known/security.txt`.
6. **Cartazes já impressos** com o endereço `vercel.app` continuam a funcionar enquanto o projeto existir na Vercel. Não o apagues.
7. **HSTS `preload`:** só deve ser ativado depois de todos os subdomínios servirem HTTPS. Exige pedido em hstspreload.org e é difícil de desfazer.

## Limites do plano Hobby

O plano gratuito é para uso pessoal e não comercial. Serve um projeto voluntário. Se uma associação assumir formalmente o projeto, rever o plano. O site é portável: qualquer alojamento estático serve `dist/`, só os cabeçalhos têm de ser reconfigurados.

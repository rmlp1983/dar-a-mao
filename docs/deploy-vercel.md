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

- Substituir o email `TODO-` em [`src/config/site.ts`](../src/config/site.ts) por um endereço criado só para o projeto. Enquanto houver um `TODO-`, o build de **produção** falha de propósito. As pré-visualizações só mostram um aviso.
- Atualizar `site` em [`astro.config.mjs`](../astro.config.mjs) com o URL final (`https://<projeto>.vercel.app` ou o domínio próprio).

## 4. Verificar os cabeçalhos

```sh
curl -sI https://<projeto>.vercel.app/ | grep -iE "content-security-policy|strict-transport|x-content-type|referrer-policy|permissions-policy|x-frame"
```

Abre também o site no Chrome com as DevTools e confirma que a consola não mostra erros de CSP.

## 5. Domínio próprio (opcional, único custo)

Em **Settings → Domains**, adiciona o domínio e segue as instruções de DNS. Depois atualiza `site` no `astro.config.mjs`. Só ativar `preload` no HSTS quando todos os subdomínios servirem HTTPS.

## Limites do plano Hobby

O plano gratuito é para uso pessoal e não comercial. Serve um projeto voluntário. Se uma associação assumir formalmente o projeto, rever o plano. O site é portável: qualquer alojamento estático serve `dist/`, só os cabeçalhos têm de ser reconfigurados.

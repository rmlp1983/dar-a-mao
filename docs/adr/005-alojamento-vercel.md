# ADR 005 — Alojamento na Vercel

- **Estado:** aceite
- **Data:** 2026-12-12

## Contexto

O mantenedor já tem conta na Vercel. O alojamento tem de ser gratuito, ter CDN, deploy automático a partir da `main`, pré-visualização por pull request e permitir cabeçalhos HTTP próprios (a CSP com `frame-ancestors` e o HSTS não funcionam numa meta tag).

## Decisão

- **Vercel, plano Hobby**, ligado ao repositório GitHub pela integração da Vercel (sem tokens locais nem segredos no repositório).
- Cabeçalhos de segurança em `vercel.json`:
  - CSP `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`
  - `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` restritiva (geolocalização só para `self`), `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`
  - Cache imutável para `/_astro/*`
- **Desligar no painel da Vercel**: Web Analytics, Speed Insights e a Vercel Toolbar / comentários nas pré-visualizações (injetam scripts de terceiros e partem a CSP).
- O site funciona no subdomínio gratuito `*.vercel.app`. Domínio próprio é opcional.

## Riscos e limitações

- ⚠ O plano Hobby é para uso **pessoal e não comercial**. Serve um projeto voluntário. Se uma associação assumir formalmente o projeto, rever (plano Pro ou migração). O site é estático e portável: muda-se de alojamento sem alterar código, só a configuração dos cabeçalhos.
- ⚠ Privacidade: a Vercel regista tecnicamente pedidos (IP, user-agent). A página `/privacidade` informa.
- Os cabeçalhos são testados contra o URL de pré-visualização (`curl -I`) em cada fase.

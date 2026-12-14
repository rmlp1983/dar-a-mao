import type { APIRoute } from 'astro';
import { site } from '../../config/site';

/** RFC 9116 security.txt, generated so the contact stays in one place (src/config/site.ts). */
export const GET: APIRoute = () => {
  // The file must say when it expires: one year after the build.
  const expires = new Date();
  expires.setFullYear(expires.getFullYear() + 1);
  const body = [
    `Contact: mailto:${site.contactEmail}`,
    `Contact: ${site.repoUrl}/security/advisories/new`,
    `Expires: ${expires.toISOString()}`,
    'Preferred-Languages: pt, en',
    `Canonical: ${new URL('/.well-known/security.txt', import.meta.env.SITE).href}`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};

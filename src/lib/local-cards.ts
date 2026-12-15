/**
 * The local and regional result cards as data: drawn by CardsView.astro, like the national ones,
 * and packed into a small JSON file (card-pack.ts). Build time only.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import CardsView from '../views/CardsView.astro';
import type { Locale } from '../i18n';
import { packCards } from './card-pack-build';

/** The JSON file with every local card in one language. */
export async function localCardsResponse(locale: Locale): Promise<Response> {
  const container = await AstroContainer.create();
  const html = await container.renderToString(CardsView, { props: { locale, part: 'local' } });
  const cards = html.match(/<article\b[\s\S]*?<\/article>/g) ?? [];
  return new Response(JSON.stringify(packCards(cards)), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

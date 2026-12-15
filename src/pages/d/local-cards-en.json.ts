/** /d/local-cards-en.json — the local and regional result cards with English labels, packed (ADR 003). */
import type { APIRoute } from 'astro';
import { localCardsResponse } from '../../lib/local-cards';

/** The same file for everyone: the questionnaire filters it on the device. */
export const GET: APIRoute = () => localCardsResponse('en');

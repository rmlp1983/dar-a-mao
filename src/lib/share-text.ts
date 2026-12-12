/**
 * F8 — The plain-text message people can send by WhatsApp or SMS: names, phones and links
 * only. Pure function, tested in tests/unit/share-text.test.ts.
 */
export interface ShareItem {
  name: string;
  phone?: string | undefined;
  url?: string | undefined;
}

export function shareText(items: readonly ShareItem[]): string {
  const blocks = items.map((i) =>
    [i.name, i.phone && `Telefone: ${i.phone}`, i.url].filter(Boolean).join('\n'),
  );
  return [
    'Contactos de ajuda:',
    ...blocks,
    'Em perigo: 112. Emergência social: 144. Chamadas gratuitas, 24 horas.',
  ].join('\n\n');
}

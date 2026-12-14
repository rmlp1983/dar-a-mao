/**
 * F8 — The plain-text message people can send by WhatsApp or SMS: names, phones and links
 * only, in the page language. Pure function, tested in tests/unit/share-and-qr.test.ts.
 */
import { ct, type ClientLocale } from '../i18n/client';

/** One service to share: its name, and its phone and link when it has them. */
export interface ShareItem {
  name: string;
  phone?: string | undefined;
  url?: string | undefined;
}

/** Builds the message: a heading, one block per service, and the emergency reminder. */
export function shareText(items: readonly ShareItem[], locale: ClientLocale = 'pt'): string {
  const blocks = items.map((i) =>
    [i.name, i.phone && ct('share.phone', { phone: i.phone }, locale), i.url]
      .filter(Boolean)
      .join('\n'),
  );
  return [ct('share.heading', {}, locale), ...blocks, ct('share.urgent', {}, locale)].join('\n\n');
}

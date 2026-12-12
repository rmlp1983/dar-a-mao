/** F8 — Share and print buttons (see src/components/ShareTools.astro). */
import { clientLocale, ct } from '../i18n/client';
import { shareText, type ShareItem } from '../lib/share-text';

function visibleItems(root: Document): ShareItem[] {
  return [...root.querySelectorAll<HTMLElement>('[data-share-item]')]
    .filter((el) => !el.closest('[hidden]'))
    .map((el) => ({
      name: el.dataset.shareName ?? '',
      phone: el.dataset.sharePhone || undefined,
      url: el.dataset.shareUrl ? new URL(el.dataset.shareUrl, location.origin).href : undefined,
    }))
    .filter((i) => i.name);
}

export function initShareTools(root: Document = document) {
  for (const tools of root.querySelectorAll<HTMLElement>('[data-share-tools]')) {
    const share = tools.querySelector<HTMLButtonElement>('[data-share]')!;
    const print = tools.querySelector<HTMLButtonElement>('[data-print]')!;
    const status = tools.querySelector<HTMLElement>('[data-share-status]')!;
    const fallback = tools.querySelector<HTMLElement>('[data-share-fallback]')!;
    const area = tools.querySelector<HTMLTextAreaElement>('[data-share-text]')!;
    tools.hidden = false;

    print.addEventListener('click', () => window.print());
    share.addEventListener('click', async () => {
      const text = shareText(visibleItems(root), clientLocale(root));
      status.textContent = '';
      if (navigator.share) {
        try {
          await navigator.share({ text });
          return;
        } catch (e) {
          if ((e as Error).name === 'AbortError') return; // the person closed the share sheet
        }
      }
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = ct('share.copied');
      } catch {
        area.value = text;
        fallback.hidden = false;
        area.focus();
        area.select();
      }
    });
  }
}

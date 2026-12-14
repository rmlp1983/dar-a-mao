/**
 * Progressive enhancement: adds "Aberto agora · fecha às 18h" under each channel
 * that has opening hours. Computed on the device; nothing is sent anywhere.
 */
import { clientLocale } from '../i18n/client';
import { openStatus, statusLabel, type Hours, type TimeZone } from '../lib/opening-hours';

/** Writes the open/closed status next to every element with opening hours (data-hours). */
export function annotateOpenNow(root: ParentNode, now: Date = new Date()): void {
  const locale = clientLocale();
  for (const el of root.querySelectorAll<HTMLElement>('[data-hours]')) {
    let hours: Hours;
    try {
      hours = JSON.parse(el.dataset.hours ?? '') as Hours;
    } catch {
      continue;
    }
    const status = openStatus(hours, now, (el.dataset.tz as TimeZone) ?? 'Europe/Lisbon');
    if (status.kind === 'unknown') continue;
    // Reuse the badge on a second pass (e.g. after the results are rebuilt).
    let badge = el.querySelector<HTMLElement>('.open-status');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'open-status';
      el.append(badge);
    }
    badge.dataset.kind = status.kind;
    badge.textContent = statusLabel(status, locale);
    // Read by the "Aberto agora" filter in the questionnaire.
    el.dataset.open = status.kind === 'open' ? '1' : '0';
  }
}

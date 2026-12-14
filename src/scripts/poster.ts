/** F14 — Poster generator on /para-tecnicos: text and QR code made on the device. */
import { qrPath } from '../lib/qr';

/** Wires the poster form: each choice updates the poster text, its link and its QR code. */
export function initPoster(root: Document = document) {
  const form = root.querySelector<HTMLFormElement>('[data-poster-form]');
  const poster = root.querySelector<HTMLElement>('[data-poster]');
  if (!form || !poster) return;
  // Form fields, the poster's text slots and its QR code.
  const place = form.querySelector<HTMLSelectElement>('[data-poster-place]')!;
  const need = form.querySelector<HTMLSelectElement>('[data-poster-need]')!;
  const sensitiveNote = form.querySelector<HTMLElement>('[data-poster-sensitive]')!;
  const needText = poster.querySelector<HTMLElement>('[data-poster-need-text]')!;
  const placeText = poster.querySelector<HTMLElement>('[data-poster-place-text]')!;
  const urlText = poster.querySelector<HTMLElement>('[data-poster-url]')!;
  const svg = poster.querySelector<SVGSVGElement>('svg.qr')!;
  // The site address in the QR code (set at build time, so a preview still points to the real site).
  const origin = poster.dataset.origin ?? location.origin;
  // "<municipality>/<need>" pairs that have their own page; others fall back to a wider page.
  const pairs = new Set((poster.dataset.pairs ?? '').split(' ').filter(Boolean));
  form.hidden = false;

  /** Redraws the poster for the chosen municipality and need. */
  const update = () => {
    const p = place.value;
    const c = need.value;
    const option = need.selectedOptions[0];
    // The most specific page that exists: municipality + need, municipality, need, or home.
    let path = '/';
    if (p && c && pairs.has(`${p}/${c}`)) path = `/concelho/${p}/${c}`;
    else if (p) path = `/concelho/${p}`;
    else if (c) path = `/ajuda/${c}`;
    const url = `${origin}${path}`;

    needText.textContent = c
      ? `${option?.dataset.name ?? ''}: há quem possa ajudar.`
      : 'Comida, casa, dinheiro, saúde e muito mais.';
    placeText.textContent = p
      ? `Serviços de apoio em ${place.selectedOptions[0]?.textContent ?? ''} e linhas nacionais.`
      : 'Serviços de apoio em todo o país.';
    urlText.textContent = url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    sensitiveNote.hidden = option?.dataset.sensitive !== '1';

    const { size, d } = qrPath(url);
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('aria-label', `Código QR para ${urlText.textContent}`);
    svg.querySelector('rect')!.setAttribute('width', String(size));
    svg.querySelector('rect')!.setAttribute('height', String(size));
    svg.querySelector('path')!.setAttribute('d', d);
    svg.dataset.url = url;
  };

  /** Switches the poster between A4 and A5 layout. */
  const size = () => {
    const a5 = form.querySelector<HTMLInputElement>('input[name="size"]:checked')?.value === 'a5';
    poster.classList.toggle('a5', a5);
    poster.classList.toggle('a4', !a5);
  };

  place.addEventListener('change', update);
  need.addEventListener('change', update);
  form.addEventListener('change', size);
  form.querySelector('[data-poster-print]')!.addEventListener('click', () => window.print());
  update();
  size();
}

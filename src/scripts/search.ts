/**
 * F5 — On-device search (/pesquisa). Loads the shared index once, searches as the person
 * types, and lists links. Nothing typed is sent, stored or put in the URL.
 */
import { prepare, searchSite, type Hit, type IndexRow, type Kind } from '../lib/site-search';

const KIND_LABEL: Record<Kind, string> = {
  ajuda: 'Necessidade',
  apoio: 'Apoio',
  recurso: 'Serviço',
  documento: 'Documento',
  concelho: 'Concelho',
};

let index: ReturnType<typeof prepare> | undefined;
let loading: Promise<ReturnType<typeof prepare>> | undefined;

function load(): Promise<ReturnType<typeof prepare>> {
  if (index) return Promise.resolve(index);
  loading ??= fetch('/d/pesquisa.json')
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<IndexRow[]>;
    })
    .then((rows) => (index = prepare(rows)));
  return loading;
}

function render(list: HTMLElement, hits: Hit[]) {
  list.replaceChildren(
    ...hits.map((h) => {
      const li = document.createElement('li');
      const kind = document.createElement('span');
      kind.className = 'hit-kind';
      kind.textContent = KIND_LABEL[h.kind];
      const a = document.createElement('a');
      a.className = 'hit-title';
      a.href = h.url;
      a.textContent = h.title;
      const p = document.createElement('p');
      p.textContent = h.summary;
      li.append(kind, a, p);
      return li;
    }),
  );
}

export function initSearch(root: Document = document) {
  const form = root.querySelector<HTMLFormElement>('[data-search]');
  const input = root.querySelector<HTMLInputElement>('#q');
  const status = root.querySelector<HTMLElement>('[data-search-status]');
  const list = root.querySelector<HTMLElement>('[data-search-results]');
  const error = root.querySelector<HTMLElement>('[data-search-error]');
  if (!form || !input || !status || !list || !error) return;
  form.hidden = false;
  input.value = '';

  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = async () => {
    const q = input.value.trim();
    if (q.length < 2) {
      list.replaceChildren();
      status.textContent = '';
      return;
    }
    try {
      const hits = searchSite(q, await load());
      if (input.value.trim() !== q) return; // a newer search is on its way
      render(list, hits);
      status.textContent = hits.length
        ? `${hits.length === 1 ? 'Encontrámos 1 resultado' : `Encontrámos ${hits.length} resultados`}.`
        : 'Não encontrámos nada. Experimenta outra palavra ou escolhe uma necessidade abaixo.';
      error.hidden = true;
    } catch {
      error.hidden = false;
      status.textContent = '';
    }
  };

  input.addEventListener('focus', () => void load().catch(() => {}), { once: true });
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(run, 150);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(timer);
    void run();
  });
}

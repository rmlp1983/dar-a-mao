/**
 * F5 — On-device search (/pesquisa). Loads the shared index once, searches as the person
 * types, and lists links. Nothing typed is sent, stored or put in the URL.
 */
import { prepare, searchSite, type Hit, type IndexRow, type Kind } from '../lib/site-search';

/** The label shown above each result, by kind of page. */
const KIND_LABEL: Record<Kind, string> = {
  ajuda: 'Necessidade',
  apoio: 'Apoio',
  recurso: 'Serviço',
  documento: 'Documento',
  concelho: 'Concelho',
};

/** The core index (saved on the first visit) and the local services (fetched on first use). */
const CORE = '/d/pesquisa.json';
const LOCAL = '/d/pesquisa-locais.json';

/** Rows of each index file, downloaded once; reset on failure so a retry can work. */
const parts = new Map<string, Promise<IndexRow[]>>();
function loadPart(url: string): Promise<IndexRow[]> {
  const cached = parts.get(url);
  if (cached) return cached;
  const promise = fetch(url).then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json() as Promise<IndexRow[]>;
  });
  parts.set(url, promise);
  promise.catch(() => parts.delete(url));
  return promise;
}

/** The prepared index with both parts, once both are loaded. */
let full: ReturnType<typeof prepare> | undefined;
/** The core alone, while the local part cannot be loaded (offline before any search). */
let coreOnly: ReturnType<typeof prepare> | undefined;

/** The index to search, and whether the local services are missing from it. */
async function load(): Promise<{ index: ReturnType<typeof prepare>; localMissing: boolean }> {
  if (full) return { index: full, localMissing: false };
  const core = await loadPart(CORE);
  try {
    full = prepare([...core, ...(await loadPart(LOCAL))]);
    return { index: full, localMissing: false };
  } catch {
    coreOnly ??= prepare(core);
    return { index: coreOnly, localMissing: true };
  }
}

/** Shows the results as a list of links, each with its kind and summary. */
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

/** Wires the search form on /pesquisa. Does nothing on other pages. */
export function initSearch(root: Document = document) {
  const form = root.querySelector<HTMLFormElement>('[data-search]');
  const input = root.querySelector<HTMLInputElement>('#q');
  const status = root.querySelector<HTMLElement>('[data-search-status]');
  const list = root.querySelector<HTMLElement>('[data-search-results]');
  const error = root.querySelector<HTMLElement>('[data-search-error]');
  if (!form || !input || !status || !list || !error) return;
  form.hidden = false;
  input.value = '';

  // Waits for a short pause in typing before searching.
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Searches what is typed (2 letters or more) and announces how many results there are. */
  const run = async () => {
    const q = input.value.trim();
    if (q.length < 2) {
      list.replaceChildren();
      status.textContent = '';
      return;
    }
    try {
      const { index, localMissing } = await load();
      const hits = searchSite(q, index);
      if (input.value.trim() !== q) return; // a newer search is on its way
      render(list, hits);
      status.textContent = hits.length
        ? `${hits.length === 1 ? 'Encontrámos 1 resultado' : `Encontrámos ${hits.length} resultados`}.`
        : 'Não encontrámos nada. Experimenta outra palavra ou escolhe uma necessidade abaixo.';
      // Offline before the local services were ever saved: say the search is incomplete.
      if (localMissing)
        status.textContent += ' Sem internet, ainda não procurámos nos serviços locais.';
      error.hidden = true;
    } catch {
      error.hidden = false;
      status.textContent = '';
    }
  };

  // Start the download as soon as the field gets focus, so the first search is instant.
  input.addEventListener('focus', () => void load().catch(() => {}), { once: true });
  // On the very first visit the worker does not control the page yet, so it cannot keep the
  // local part. Ask once more when it takes over, so searching local services works offline.
  if ('serviceWorker' in navigator && !navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => void fetch(LOCAL).catch(() => undefined),
      { once: true },
    );
  }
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

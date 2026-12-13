/**
 * F2 + F3 with JavaScript, on /encontrar-ajuda (progressive enhancement of the no-JS flow).
 *
 * Privacy (principle 3, ADR 002): answers live in memory and sessionStorage only.
 * The URL never changes (history entries use the same address), and the data files
 * fetched here are the same for everyone, so the server never learns the answers.
 * Location, when asked for, is turned into a municipality on the device and discarded.
 */
import { annotateOpenNow } from './open-now';
import { GROUP_ORDER, compareRanked, groupOf, type GeoPlace, type Group } from '../lib/results';
import { NO_PLACE } from '../lib/quiz-codes';
import { nearestPlace, normalize, searchPlaces } from '../lib/search-concelho';
import { ct } from '../i18n/client';

type Step = 'need' | 'place' | 'results';
interface State {
  step: Step;
  cats: string[]; // neutral codes, e.g. "a1"
  place: string | null; // DTMN code or NO_PLACE
  situations: string[];
  filters: string[];
}
interface Place extends GeoPlace {
  name: string;
  region: string;
  centroid: { lat: number; lon: number };
}

const STORE_KEY = 'gu.q';
const TITLES: Record<Step, () => string> = {
  need: () => ct('title.need'),
  place: () => ct('title.need'),
  results: () => ct('title.results'),
};

const $ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) =>
  root.querySelector<T & Element>(sel) as T;
const $$ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => [
  ...root.querySelectorAll<T & Element>(sel),
];

/* ---------- data (same files for everyone; cached promises) ---------- */

let placesPromise: Promise<Place[]> | undefined;
function loadPlaces(): Promise<Place[]> {
  placesPromise ??= fetch('/d/concelhos.json')
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<Array<[string, string, string, string, string, number, number]>>;
    })
    .then((rows) =>
      rows.map(([code, name, distrito, nuts3, region, lat, lon]) => ({
        code,
        name,
        distrito,
        nuts3,
        region,
        timezone: '',
        centroid: { lat, lon },
      })),
    );
  placesPromise.catch(() => (placesPromise = undefined));
  return placesPromise;
}

let cardsPromise: Promise<HTMLElement[]> | undefined;
/** The cards in the page language (data-cards on #quiz); same file for everyone. */
function loadCards(url: string): Promise<HTMLElement[]> {
  cardsPromise ??= fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.text();
    })
    .then((html) => {
      // Inert document: scripts in it never run. Same-origin, build-time content.
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return $$<HTMLElement>(doc, 'article[data-result]');
    });
  cardsPromise.catch(() => (cardsPromise = undefined));
  return cardsPromise;
}

/* ---------- state ---------- */

function readState(): State {
  const empty: State = { step: 'need', cats: [], place: null, situations: [], filters: [] };
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    return raw ? { ...empty, ...(JSON.parse(raw) as Partial<State>) } : empty;
  } catch {
    return empty;
  }
}

function saveState(s: State): void {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(s));
  } catch {
    /* storage disabled: memory only */
  }
}

/* ---------- main ---------- */

export function initQuiz(): void {
  const found = document.getElementById('quiz');
  if (!found) return;
  const root: HTMLElement = found;

  const cardsUrl = root.dataset.cards ?? '/d/cartoes';
  const categories = JSON.parse(root.dataset.categories ?? '[]') as Array<[string, string, string]>;
  const catId = new Map(categories.map(([code, id]) => [code, id]));
  const catLabel = new Map(categories.map(([code, , label]) => [code, label]));
  const situationAudiences = new Map(
    (JSON.parse(root.dataset.situations ?? '[]') as Array<[string, string[]]>).map(([id, a]) => [
      id,
      a,
    ]),
  );

  const state = readState();
  const sections = new Map<Step, HTMLElement>(
    $$<HTMLElement>(root, '[data-step]').map((el) => [el.dataset.step as Step, el]),
  );

  for (const el of $$<HTMLElement>(root, '[data-js-only]')) el.hidden = false;

  // Warm the caches while the person reads the first question (results then appear at once).
  setTimeout(() => {
    loadPlaces().catch(() => undefined);
    loadCards(cardsUrl).catch(() => undefined);
  }, 300);

  /* ----- navigation between steps (same URL, so nothing revealing in the history) ----- */

  function show(step: Step, focus: boolean): void {
    const apply = () => {
      for (const [name, el] of sections) el.hidden = name !== step;
      document.title = document.title.replace(/—.*$/, `— ${TITLES[step]()}`);
      if (step === 'results') void renderResults();
      if (step === 'place') void preparePlace();
      if (focus) $<HTMLElement>(sections.get(step)!, '[tabindex="-1"]').focus();
    };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce && 'startViewTransition' in document) document.startViewTransition(apply);
    else apply();
  }

  function goTo(step: Step): void {
    root.dataset.moved = '';
    state.step = step;
    saveState(state);
    history.pushState({ quizStep: step }, '', location.href);
    show(step, true);
  }

  window.addEventListener('popstate', (e) => {
    const step = (e.state as { quizStep?: Step } | null)?.quizStep ?? 'need';
    state.step = step;
    saveState(state);
    show(step, true);
  });

  /* ----- question 2: needs ----- */

  for (const link of $$<HTMLAnchorElement>(root, 'a[data-cat]')) {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      state.cats = [link.dataset.cat!];
      goTo('place');
    });
  }

  const single = $<HTMLElement>(root, '[data-single]');
  const multi = $<HTMLFormElement>(root, 'form[data-multi]');
  const toggle = $<HTMLButtonElement>(root, '[data-toggle-multi]');
  const multiError = $<HTMLElement>(root, '[data-multi-error]');
  toggle.addEventListener('click', () => {
    const on = toggle.getAttribute('aria-pressed') !== 'true';
    toggle.setAttribute('aria-pressed', String(on));
    toggle.textContent = ct(on ? 'multi.on' : 'multi.off');
    multi.hidden = !on;
    single.hidden = on;
    $<HTMLElement>(root, '[data-hint-single]').textContent = ct(
      on ? 'multi.hintOn' : 'multi.hintOff',
    );
    if (on) $<HTMLInputElement>(multi, 'input').focus();
  });
  multi.addEventListener('submit', (e) => {
    e.preventDefault();
    const chosen = $$<HTMLInputElement>(multi, 'input[name="c"]:checked').map((i) => i.value);
    multiError.hidden = chosen.length > 0;
    if (!chosen.length) return;
    state.cats = chosen;
    goTo('place');
  });

  /* ----- question 3: place (APG combobox pattern) ----- */

  const placeForm = $<HTMLFormElement>(root, 'form[data-place-form]');
  const input = $<HTMLInputElement>(root, '#place-input');
  const list = $<HTMLUListElement>(root, '#place-list');
  const status = $<HTMLElement>(root, '[data-place-status]');
  const placeError = $<HTMLElement>(root, '[data-place-error]');
  const geoBtn = $<HTMLButtonElement>(root, '[data-geo]');
  const geoResult = $<HTMLElement>(root, '[data-geo-result]');
  let places: Place[] = [];
  let suggestions: Place[] = [];
  let active = -1;

  const labelOf = (p: Place) => {
    const twins = places.filter((x) => x.name === p.name).length > 1;
    return twins ? `${p.name} (${p.distrito})` : p.name;
  };

  async function preparePlace() {
    try {
      places = await loadPlaces();
    } catch {
      status.textContent = ct('place.loadError');
      return;
    }
    const current = places.find((p) => p.code === state.place);
    if (current && !input.value) input.value = labelOf(current);
    // Typed before the list arrived (fast typing, slow network): show the suggestions now.
    else if (!state.place && input.value.trim()) input.dispatchEvent(new Event('input'));
  }

  function closeList() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }

  function setActive(i: number) {
    const items = $$<HTMLElement>(list, '[role="option"]');
    if (!items.length) return;
    active = (i + items.length) % items.length;
    items.forEach((el, n) => el.setAttribute('aria-selected', String(n === active)));
    input.setAttribute('aria-activedescendant', items[active]!.id);
    items[active]!.scrollIntoView({ block: 'nearest' });
  }

  function choose(p: Place) {
    state.place = p.code;
    saveState(state);
    input.value = labelOf(p);
    input.removeAttribute('aria-invalid');
    placeError.hidden = true;
    closeList();
    status.textContent = ct('place.chosen', { place: labelOf(p) });
  }

  input.addEventListener('input', () => {
    state.place = null;
    geoResult.hidden = true;
    suggestions = searchPlaces(input.value, places);
    const items = suggestions.map((p, i) => {
      const li = document.createElement('li');
      li.id = `place-opt-${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.append(p.name);
      const small = document.createElement('span');
      small.className = 'place-district';
      small.textContent =
        p.region === 'continente' ? p.distrito : p.distrito.replace(/^Ilha d\w* /, '');
      li.append(small);
      // pointerdown would steal focus from the input; click keeps 2.5.2 (up-event) behaviour.
      li.addEventListener('mousedown', (e) => e.preventDefault());
      li.addEventListener('click', () => choose(p));
      return li;
    });
    list.replaceChildren(...items);
    const open = items.length > 0;
    list.hidden = !open;
    input.setAttribute('aria-expanded', String(open));
    active = -1;
    input.removeAttribute('aria-activedescendant');
    status.textContent = input.value.trim()
      ? open
        ? items.length === 1
          ? ct('place.suggestions1')
          : ct('place.suggestionsN', { n: items.length })
        : ct('place.noMatch')
      : '';
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (list.hidden) return;
      e.preventDefault();
      setActive(active + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Enter' && !list.hidden && active >= 0) {
      e.preventDefault();
      choose(suggestions[active]!);
    } else if (e.key === 'Escape' && !list.hidden) {
      // Closing the list must not count towards the double-Escape quick exit.
      e.stopPropagation();
      closeList();
    }
  });
  input.addEventListener('blur', () => setTimeout(closeList, 150));

  placeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    void submitPlace();
  });

  async function submitPlace() {
    if (!state.place && input.value.trim()) {
      // Pressed before the list arrived: wait for it rather than reject a valid name.
      if (!places.length) await preparePlace();
      // Accept a typed name that matches exactly one municipality.
      const exact = places.filter((p) => normalize(p.name) === normalize(input.value));
      if (exact.length === 1) choose(exact[0]!);
    }
    if (!state.place) {
      placeError.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', 'place-hint');
      input.focus();
      return;
    }
    goTo('results');
  }

  $<HTMLButtonElement>(root, '[data-no-place]').addEventListener('click', () => {
    state.place = NO_PLACE;
    input.value = '';
    goTo('results');
  });

  if ('geolocation' in navigator) {
    geoBtn.hidden = false;
    geoBtn.addEventListener('click', () => {
      geoResult.hidden = false;
      geoResult.textContent = ct('geo.searching');
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          places = await loadPlaces();
          const p = nearestPlace(pos.coords.latitude, pos.coords.longitude, places);
          // The coordinates go out of scope here: never stored, never sent.
          if (!p) return;
          choose(p);
          geoResult.textContent = ct('geo.found', { place: labelOf(p) });
        },
        () => {
          geoResult.textContent = ct('geo.error');
          input.focus();
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
      );
    });
  }

  for (const b of $$<HTMLButtonElement>(root, '[data-back]')) {
    b.addEventListener('click', () => history.back());
  }

  /* ----- results ----- */

  const groupsEl = $<HTMLElement>(root, '[data-groups]');
  const countEl = $<HTMLElement>(root, '[data-count]');
  const emptyLocal = $<HTMLElement>(root, '[data-empty-local]');
  const filteredOut = $<HTMLElement>(root, '[data-filtered-out]');
  const loadError = $<HTMLElement>(root, '[data-load-error]');
  const summary = $<HTMLElement>(root, '[data-summary]');

  async function renderResults() {
    loadError.hidden = true;
    let cards: HTMLElement[];
    try {
      [places, cards] = await Promise.all([loadPlaces(), loadCards(cardsUrl)]);
    } catch {
      loadError.hidden = false;
      return;
    }
    const byCode = new Map(places.map((p) => [p.code, p]));
    const place = state.place && state.place !== NO_PLACE ? byCode.get(state.place) : undefined;
    const ids = state.cats.map((c) => catId.get(c)).filter((x): x is string => !!x);
    const anything = ids.includes('outra') || ids.length === 0;

    const ranked = cards
      .map((card) => {
        const d = card.dataset;
        const cats = (d.cats ?? '').split(' ');
        if (!anything && !cats.some((c) => ids.includes(c))) return null;
        const g = groupOf(
          { scope: d.scope ?? '', codes: (d.locs ?? '').split(' ').filter(Boolean) },
          place,
          byCode,
        );
        if (!g) return null;
        const group: Group = d.now === '1' ? 'now' : g;
        return { card, group, emergency: d.emergency === '1', name: d.name ?? '' };
      })
      .filter((x): x is NonNullable<typeof x> => !!x)
      .sort(compareRanked);

    const titles: Record<Group, string> = {
      now: ct('group.now'),
      local: place ? ct('group.local', { place: place.name }) : ct('group.near'),
      regional: ct('group.regional'),
      national: ct('group.national'),
    };
    const sectionsEls = GROUP_ORDER.flatMap((g) => {
      const items = ranked.filter((x) => x.group === g);
      if (!items.length) return [];
      const section = document.createElement('section');
      section.className = 'group';
      section.dataset.groupSection = g;
      const h = document.createElement('h3');
      h.textContent = titles[g];
      const ul = document.createElement('ul');
      ul.className = 'cards';
      ul.setAttribute('role', 'list');
      for (const x of items) {
        const li = document.createElement('li');
        li.append(document.importNode(x.card, true));
        ul.append(li);
      }
      section.append(h, ul);
      return [section];
    });
    groupsEl.replaceChildren(...sectionsEls);
    annotateOpenNow(groupsEl);

    // Empty state (never a dead end): say so, then national help and the 144 below.
    const noLocal =
      !!place &&
      !ranked.some(
        (x) =>
          x.group === 'local' ||
          x.group === 'regional' ||
          (x.group === 'now' && x.card.dataset.scope !== 'nacional'),
      );
    emptyLocal.hidden = !noLocal;
    if (noLocal && place) {
      const a = document.createElement('a');
      a.href = '/sugerir-recurso';
      a.textContent = ct('empty.suggest');
      emptyLocal.replaceChildren(ct('empty.local', { place: place.name }), a, '.');
    }

    // 112 and 144 appear once: hide the fallback card when the data already lists the line.
    for (const li of $$<HTMLElement>(root, '[data-core-slot] [data-number]')) {
      li.hidden = !!groupsEl.querySelector(`a[href="tel:${li.dataset.number}"]`);
    }

    const labels = state.cats.map((c) => catLabel.get(c) ?? '').filter(Boolean);
    const what =
      labels.length > 1
        ? `${labels.slice(0, -1).join(', ')} ${ct('and')} ${labels.at(-1)}`
        : (labels[0] ?? ct('summary.help'));
    summary.textContent = place
      ? ct('summary.in', { what, place: place.name })
      : ct('summary.everywhere', { what });

    applyRefinements();
  }

  /* ----- question 4 (optional) and filter chips: reorder and filter, never remove help ----- */

  const situationBoxes = $$<HTMLInputElement>(root, 'input[data-situation]');
  const chips = $$<HTMLButtonElement>(root, '[data-filter]');
  for (const box of situationBoxes) box.checked = state.situations.includes(box.value);
  for (const chip of chips)
    chip.setAttribute('aria-pressed', String(state.filters.includes(chip.dataset.filter!)));

  function applyRefinements() {
    const audiences = new Set(state.situations.flatMap((s) => situationAudiences.get(s) ?? []));
    for (const ul of $$<HTMLUListElement>(groupsEl, 'ul.cards')) {
      const lis = $$<HTMLLIElement>(ul, ':scope > li');
      for (const li of lis) {
        const card = $<HTMLElement>(li, 'article');
        const match = (card.dataset.aud ?? '').split(' ').some((a) => audiences.has(a));
        card.classList.toggle('is-match', match);
        const note = card.querySelector<HTMLElement>('.resource-match');
        if (note) note.hidden = !match;
        li.dataset.match = match ? '1' : '0';
      }
      // Stable: matches first, original order otherwise.
      const sorted = [...lis].sort((a, b) => Number(b.dataset.match) - Number(a.dataset.match));
      ul.replaceChildren(...sorted);
    }

    const f = new Set(state.filters);
    let visible = 0;
    let total = 0;
    for (const li of $$<HTMLLIElement>(groupsEl, 'ul.cards > li')) {
      const card = $<HTMLElement>(li, 'article');
      total++;
      const ok =
        (!f.has('open') || !!card.querySelector('[data-open="1"]')) &&
        (!f.has('noappt') || card.dataset.noappt === '1') &&
        (!f.has('phone') || card.dataset.phone === '1');
      li.hidden = !ok;
      if (ok) visible++;
    }
    for (const section of $$<HTMLElement>(groupsEl, '[data-group-section]')) {
      section.hidden = !section.querySelector('li:not([hidden])');
    }
    filteredOut.hidden = !(total > 0 && visible === 0);
    countEl.textContent =
      total === 0
        ? ct('count.none')
        : visible === 1
          ? ct(f.size ? 'count.oneFiltered' : 'count.one')
          : ct(f.size ? 'count.manyFiltered' : 'count.many', { n: visible });
  }

  for (const box of situationBoxes) {
    box.addEventListener('change', () => {
      state.situations = situationBoxes.filter((b) => b.checked).map((b) => b.value);
      saveState(state);
      applyRefinements();
    });
  }
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      const on = chip.getAttribute('aria-pressed') !== 'true';
      chip.setAttribute('aria-pressed', String(on));
      state.filters = chips
        .filter((c) => c.getAttribute('aria-pressed') === 'true')
        .map((c) => c.dataset.filter!);
      saveState(state);
      applyRefinements();
    });
  }
  $<HTMLButtonElement>(root, '[data-clear-filters]').addEventListener('click', () => {
    for (const chip of chips) chip.setAttribute('aria-pressed', 'false');
    state.filters = [];
    saveState(state);
    applyRefinements();
  });

  $<HTMLButtonElement>(root, '[data-restart]').addEventListener('click', () => {
    Object.assign(state, { cats: [], place: null, situations: [], filters: [] });
    input.value = '';
    for (const box of situationBoxes) box.checked = false;
    for (const chip of chips) chip.setAttribute('aria-pressed', 'false');
    for (const box of $$<HTMLInputElement>(multi, 'input')) box.checked = false;
    goTo('need');
  });

  /* ----- restore after a reload (same tab only) ----- */

  const restored = (history.state as { quizStep?: Step } | null)?.quizStep;
  const step: Step =
    restored === 'results' && state.cats.length && state.place
      ? 'results'
      : restored === 'place' && state.cats.length
        ? 'place'
        : 'need';
  state.step = step;
  history.replaceState({ quizStep: step }, '', location.href);
  if (step !== 'need') show(step, false);
  // Until now, a tap on a need follows the plain link (the version without JavaScript),
  // which also works. Tests wait for this mark before using the enhanced questionnaire.
  root.dataset.ready = '';
}

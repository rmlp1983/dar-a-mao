/**
 * F2 + F3 with JavaScript, on /encontrar-ajuda (progressive enhancement of the no-JS flow).
 *
 * Privacy (principle 3, ADR 002): answers live in memory and sessionStorage only.
 * The URL never changes (history entries use the same address), and the data files
 * fetched here are the same for everyone, so the server never learns the answers.
 * Location, when asked for, is turned into a municipality on the device and discarded.
 */
import { annotateOpenNow } from './open-now';
import { unpackCards, type CardMeta, type PackedCards } from '../lib/card-pack';
import { GROUP_ORDER, compareRanked, groupOf, type GeoPlace, type Group } from '../lib/results';
import { NO_PLACE } from '../lib/quiz-codes';
import { nearestPlace, normalize, searchPlaces } from '../lib/search-concelho';
import { ct } from '../i18n/client';

/** The three screens of the questionnaire. */
type Step = 'need' | 'place' | 'results';
/** The answers so far, kept in memory and in sessionStorage (this tab only). */
interface State {
  step: Step;
  cats: string[]; // neutral codes, e.g. "a1"
  place: string | null; // DTMN code or NO_PLACE
  situations: string[];
  filters: string[];
}
/** A municipality as loaded from /d/concelhos.json, with its centre for "use my location". */
interface Place extends GeoPlace {
  name: string;
  region: string;
  centroid: { lat: number; lon: number };
}

/** sessionStorage key for the answers; short and neutral on purpose. */
const STORE_KEY = 'gu.q';
/** The tab title for each screen (always after the neutral site name). */
const TITLES: Record<Step, () => string> = {
  need: () => ct('title.need'),
  place: () => ct('title.need'),
  results: () => ct('title.results'),
};

/** querySelector shorthand: the first match of `sel` inside `root`. */
const $ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) =>
  root.querySelector<T & Element>(sel) as T;
/** querySelectorAll shorthand, as an array. */
const $$ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => [
  ...root.querySelectorAll<T & Element>(sel),
];

/* ---------- data (same files for everyone; cached promises) ---------- */

/** The municipalities, loaded once; reset on failure so a retry can work. */
let placesPromise: Promise<Place[]> | undefined;
/** Loads the municipality list (compact rows: code, name, district, NUTS III, region, lat, lon). */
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

/** The national cards, loaded once; reset on failure so a retry can work. */
let cardsPromise: Promise<HTMLElement[]> | undefined;
/** Cards from build-time HTML. Inert document: scripts in it never run. */
const parseCards = (html: string): HTMLElement[] =>
  $$<HTMLElement>(new DOMParser().parseFromString(html, 'text/html'), 'article[data-result]');

/** The national cards (data-cards on #quiz); the same file for everyone. */
function loadCards(url: string): Promise<HTMLElement[]> {
  cardsPromise ??= fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.text();
    })
    .then(parseCards);
  cardsPromise.catch(() => (cardsPromise = undefined));
  return cardsPromise;
}

/** The local cards, still packed, loaded once; reset on failure so a retry can work. */
let localPromise: Promise<PackedCards> | undefined;
/** Loads every local card (data-cards-local on #quiz); the same file for everyone. */
function loadLocalCards(url: string): Promise<PackedCards> {
  localPromise ??= fetch(url).then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json() as Promise<PackedCards>;
  });
  localPromise.catch(() => (localPromise = undefined));
  return localPromise;
}

/* ---------- state ---------- */

/** The saved answers, or empty ones (also when storage is disabled or the data is broken). */
function readState(): State {
  const empty: State = { step: 'need', cats: [], place: null, situations: [], filters: [] };
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    return raw ? { ...empty, ...(JSON.parse(raw) as Partial<State>) } : empty;
  } catch {
    return empty;
  }
}

/** Saves the answers for this tab, so a reload keeps them. */
function saveState(s: State): void {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(s));
  } catch {
    /* storage disabled: memory only */
  }
}

/* ---------- main ---------- */

/** Enhances the questionnaire on /encontrar-ajuda. Does nothing on other pages. */
export function initQuiz(): void {
  const found = document.getElementById('quiz');
  if (!found) return;
  const root: HTMLElement = found;

  // Data attributes written at build time: cards URL, [code, id, label] per need, audiences per situation.
  const cardsUrl = root.dataset.cards ?? '/d/cartoes';
  const localCardsUrl = root.dataset.cardsLocal ?? '/d/cartoes-locais.json';
  const categories = JSON.parse(root.dataset.categories ?? '[]') as Array<[string, string, string]>;
  // Neutral code → category id, and code → label for the summary sentence.
  const catId = new Map(categories.map(([code, id]) => [code, id]));
  const catLabel = new Map(categories.map(([code, , label]) => [code, label]));
  // Situation id → audiences it highlights.
  const situationAudiences = new Map(
    (JSON.parse(root.dataset.situations ?? '[]') as Array<[string, string[]]>).map(([id, a]) => [
      id,
      a,
    ]),
  );

  const state = readState();
  // The <section> of each screen.
  const sections = new Map<Step, HTMLElement>(
    $$<HTMLElement>(root, '[data-step]').map((el) => [el.dataset.step as Step, el]),
  );

  // Controls that only work with JavaScript start hidden; show them now.
  for (const el of $$<HTMLElement>(root, '[data-js-only]')) el.hidden = false;

  // Warm the caches while the person reads the first question (results then appear at once).
  setTimeout(() => {
    loadPlaces().catch(() => undefined);
    loadCards(cardsUrl).catch(() => undefined);
    loadLocalCards(localCardsUrl).catch(() => undefined);
  }, 300);
  // On the very first visit the worker does not control the page yet, so it cannot keep that
  // download. Ask once more when it takes over, so local results also work offline later.
  if ('serviceWorker' in navigator && !navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => void fetch(localCardsUrl).catch(() => undefined),
      { once: true },
    );
  }

  /* ----- navigation between steps (same URL, so nothing revealing in the history) ----- */

  /** Shows one screen, updates the title, and moves focus to its heading when asked. */
  function show(step: Step, focus: boolean): void {
    // Switching screens, wrapped in a view transition unless reduced motion is preferred.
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

  /** Goes to a screen with a new history entry at the same URL, so Back returns here. */
  function goTo(step: Step): void {
    root.dataset.moved = '';
    state.step = step;
    saveState(state);
    history.pushState({ quizStep: step }, '', location.href);
    show(step, true);
  }

  // Browser Back/Forward: show the screen saved in that history entry.
  window.addEventListener('popstate', (e) => {
    const step = (e.state as { quizStep?: Step } | null)?.quizStep ?? 'need';
    state.step = step;
    saveState(state);
    show(step, true);
  });

  /* ----- question 2: needs ----- */

  // One need: a tap on its link goes straight to question 3.
  for (const link of $$<HTMLAnchorElement>(root, 'a[data-cat]')) {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      state.cats = [link.dataset.cat!];
      goTo('place');
    });
  }

  // "Several needs" mode: a form with checkboxes instead of the single links.
  const single = $<HTMLElement>(root, '[data-single]');
  const multi = $<HTMLFormElement>(root, 'form[data-multi]');
  const toggle = $<HTMLButtonElement>(root, '[data-toggle-multi]');
  const multiError = $<HTMLElement>(root, '[data-multi-error]');
  // Switches between one need (links) and several needs (checkboxes).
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
  // Several needs: at least one must be chosen.
  multi.addEventListener('submit', (e) => {
    e.preventDefault();
    const chosen = $$<HTMLInputElement>(multi, 'input[name="c"]:checked').map((i) => i.value);
    multiError.hidden = chosen.length > 0;
    if (!chosen.length) return;
    state.cats = chosen;
    goTo('place');
  });

  /* ----- question 3: place (APG combobox pattern) ----- */

  // Elements of question 3: the place combobox, its list and messages, and the location button.
  const placeForm = $<HTMLFormElement>(root, 'form[data-place-form]');
  const input = $<HTMLInputElement>(root, '#place-input');
  const list = $<HTMLUListElement>(root, '#place-list');
  const status = $<HTMLElement>(root, '[data-place-status]');
  const placeError = $<HTMLElement>(root, '[data-place-error]');
  const geoBtn = $<HTMLButtonElement>(root, '[data-geo]');
  const geoResult = $<HTMLElement>(root, '[data-geo-result]');
  // All municipalities, the suggestions shown, and the highlighted suggestion (-1 = none).
  let places: Place[] = [];
  let suggestions: Place[] = [];
  let active = -1;

  /** A municipality's name, with its district when another one has the same name. */
  const labelOf = (p: Place) => {
    const twins = places.filter((x) => x.name === p.name).length > 1;
    return twins ? `${p.name} (${p.distrito})` : p.name;
  };

  /** Loads the municipalities for question 3 and refills the field with a saved answer. */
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

  /** Closes the suggestion list. */
  function closeList() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }

  /** Highlights a suggestion by index (wraps around) for the arrow keys. */
  function setActive(i: number) {
    const items = $$<HTMLElement>(list, '[role="option"]');
    if (!items.length) return;
    active = (i + items.length) % items.length;
    items.forEach((el, n) => el.setAttribute('aria-selected', String(n === active)));
    input.setAttribute('aria-activedescendant', items[active]!.id);
    items[active]!.scrollIntoView({ block: 'nearest' });
  }

  /** Accepts a municipality: saves it, fills the field and announces it. */
  function choose(p: Place) {
    state.place = p.code;
    saveState(state);
    input.value = labelOf(p);
    input.removeAttribute('aria-invalid');
    placeError.hidden = true;
    closeList();
    status.textContent = ct('place.chosen', { place: labelOf(p) });
  }

  // Typing: a changed text clears the choice and rebuilds the suggestions.
  input.addEventListener('input', () => {
    state.place = null;
    geoResult.hidden = true;
    suggestions = searchPlaces(input.value, places);
    // One <li role=option> per suggestion, with the district in small type.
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
    // Announced to screen readers: how many suggestions, or none.
    status.textContent = input.value.trim()
      ? open
        ? items.length === 1
          ? ct('place.suggestions1')
          : ct('place.suggestionsN', { n: items.length })
        : ct('place.noMatch')
      : '';
  });

  // Keyboard: arrows move through suggestions, Enter chooses, Escape closes the list.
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
  // Delay so a click on a suggestion lands before the list closes.
  input.addEventListener('blur', () => setTimeout(closeList, 150));

  placeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    void submitPlace();
  });

  /** "Ver ajuda": accepts the place (or an exact typed name) and shows the results. */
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

  // "Prefiro não dizer": national help only.
  $<HTMLButtonElement>(root, '[data-no-place]').addEventListener('click', () => {
    state.place = NO_PLACE;
    input.value = '';
    goTo('results');
  });

  // "Usar a minha localização": only offered when the browser supports it.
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

  // The "Voltar" buttons behave like the browser's Back.
  for (const b of $$<HTMLButtonElement>(root, '[data-back]')) {
    b.addEventListener('click', () => history.back());
  }

  /* ----- results ----- */

  // Elements of the results screen.
  const groupsEl = $<HTMLElement>(root, '[data-groups]');
  const countEl = $<HTMLElement>(root, '[data-count]');
  const emptyLocal = $<HTMLElement>(root, '[data-empty-local]');
  const filteredOut = $<HTMLElement>(root, '[data-filtered-out]');
  const loadError = $<HTMLElement>(root, '[data-load-error]');
  const localUnavailable = $<HTMLElement>(root, '[data-local-unavailable]');
  const summary = $<HTMLElement>(root, '[data-summary]');

  /** Builds the results: picks and groups the cards for the answers, then the summary sentence. */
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
    // The chosen municipality, or none for "Prefiro não dizer".
    const place = state.place && state.place !== NO_PLACE ? byCode.get(state.place) : undefined;
    // Local cards only matter with a place. Offline before they were ever saved, the national
    // results still show, with a note instead of a false "no local services".
    let localMissing = false;
    if (place) {
      try {
        // Only the cards that serve this place are built, out of all the country's.
        const here = (m: CardMeta) => groupOf(m, place, byCode) !== null;
        const local = unpackCards(await loadLocalCards(localCardsUrl), here);
        cards = [...cards, ...parseCards(local.join(''))];
      } catch {
        localMissing = true;
      }
    }
    localUnavailable.hidden = !localMissing;
    // The chosen category ids; "outra" or none means every need.
    const ids = state.cats.map((c) => catId.get(c)).filter((x): x is string => !!x);
    const anything = ids.includes('outra') || ids.length === 0;

    // Each card that answers a chosen need and serves the place, with its section, sorted.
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

    // Section headings.
    const titles: Record<Group, string> = {
      now: ct('group.now'),
      local: place ? ct('group.local', { place: place.name }) : ct('group.near'),
      regional: ct('group.regional'),
      national: ct('group.national'),
    };
    // One <section> per non-empty group, in the fixed order.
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
      !localMissing &&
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

    // The summary sentence, e.g. "Comida, em Lisboa."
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

  // Question 4 checkboxes and the filter buttons, restored from the saved answers.
  const situationBoxes = $$<HTMLInputElement>(root, 'input[data-situation]');
  const chips = $$<HTMLButtonElement>(root, '[data-filter]');
  for (const box of situationBoxes) box.checked = state.situations.includes(box.value);
  for (const chip of chips)
    chip.setAttribute('aria-pressed', String(state.filters.includes(chip.dataset.filter!)));

  /** Applies question 4 (highlight and move matches up) and the filters (hide), then counts. */
  function applyRefinements() {
    // Audiences of the situations ticked in question 4.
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

    // Active filters: "open" (open now), "noappt" (no appointment), "phone".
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

  // Question 4: re-apply on every change.
  for (const box of situationBoxes) {
    box.addEventListener('change', () => {
      state.situations = situationBoxes.filter((b) => b.checked).map((b) => b.value);
      saveState(state);
      applyRefinements();
    });
  }
  // Filters: toggle on click and re-apply.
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
  // "Limpar filtros".
  $<HTMLButtonElement>(root, '[data-clear-filters]').addEventListener('click', () => {
    for (const chip of chips) chip.setAttribute('aria-pressed', 'false');
    state.filters = [];
    saveState(state);
    applyRefinements();
  });

  // "Mudar respostas": clears every answer and returns to question 2 (the needs).
  $<HTMLButtonElement>(root, '[data-restart]').addEventListener('click', () => {
    Object.assign(state, { cats: [], place: null, situations: [], filters: [] });
    input.value = '';
    for (const box of situationBoxes) box.checked = false;
    for (const chip of chips) chip.setAttribute('aria-pressed', 'false');
    for (const box of $$<HTMLInputElement>(multi, 'input')) box.checked = false;
    goTo('need');
  });

  /* ----- restore after a reload (same tab only) ----- */

  // After a reload, return to the saved screen only if its answers are still there.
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

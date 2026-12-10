const ATOMIC_BASE = 'https://static.cloud.coveo.com/atomic/v3.64.1';

// Public search-only credentials (the same values amd.com renders into its page source).
const COVEO = {
  organizationId: 'xilinxcomprode2rjoqok',
  accessToken: 'xxa724b833-6650-4e49-9f3e-11323e1e123a',
};

// Presets ported from SearchLayout.java (amdSearchType).
const SEARCH_TYPES = {
  site: {
    hub: 'Site',
    advancedQuery: 'NOT(@amd_internal_filters=="Hide in Site Search" OR @amd_result_type=="Videos" OR (@sourcetype=="Lithium" AND @liboardinteractionstyle==("forum","tkb")))',
  },
  community: {
    hub: 'Community',
    advancedQuery: '@source=="Adaptive Support Community"',
  },
};

/**
 * Resolves the page language: section/link `language` > page metadata > first path segment.
 * @param {string} [override] Authored language
 * @returns {string} Two-letter language code (defaults to `en`)
 */
function resolveLanguage(override) {
  const meta = document.head.querySelector('meta[name="locale"], meta[name="language"]')?.content;
  const fromPath = window.location.pathname.match(/^\/([a-z]{2})(?:[-_][a-z]{2})?\//i)?.[1];
  return (override || meta || fromPath || 'en').slice(0, 2).toLowerCase();
}

/**
 * Reads widget config. Precedence: section metadata > widget link query params > preset defaults.
 * Both sources use the same keys (`type`, `hub`, `filter`, `perPage`, `layout`, `hideFacets`,
 * `hideSort`, `hideSearchBox`, `minQuery`, `urlState`, `language`).
 * @param {Element} widget The widget element
 * @returns {object} Resolved config
 */
export function readSearchConfig(widget) {
  const section = widget.closest('.section');
  const raw = { ...widget.dataset, ...(section ? section.dataset : {}) };
  const preset = SEARCH_TYPES[raw.type || 'site'] || SEARCH_TYPES.site;
  const flag = (value) => value === 'true' || value === '';
  return {
    hub: raw.hub || preset.hub,
    language: resolveLanguage(raw.language),
    advancedQuery: [preset.advancedQuery, raw.filter].filter(Boolean).map((q) => `(${q})`).join(' AND '),
    perPage: raw.perPage || '12',
    layout: raw.layout === 'grid' ? 'grid' : 'list',
    hideFacets: flag(raw.hideFacets),
    hideSort: flag(raw.hideSort),
    hideSearchBox: flag(raw.hideSearchBox),
    minQuery: raw.minQuery || '1',
    urlState: raw.urlState !== 'false',
  };
}

/**
 * Loads the Atomic stylesheet and module once per page.
 * @returns {Promise<void>}
 */
function loadAtomic() {
  if (!window.amdAtomicLoaded) {
    window.amdAtomicLoaded = new Promise((resolve, reject) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = `${ATOMIC_BASE}/themes/coveo.css`;
      document.head.append(css);
      const script = document.createElement('script');
      script.type = 'module';
      script.src = `${ATOMIC_BASE}/atomic.esm.js`;
      script.addEventListener('error', () => reject(new Error('Coveo Atomic failed to load')));
      document.head.append(script);
      customElements.whenDefined('atomic-search-interface').then(resolve);
    });
  }
  return window.amdAtomicLoaded;
}

/**
 * Applies authored config to the static Atomic markup: removes unused sections and sets attributes.
 * @param {Element} widget The widget element
 * @param {object} config Resolved config
 * @returns {Element} The atomic-search-interface element
 */
function configureMarkup(widget, config) {
  const searchInterface = widget.querySelector('atomic-search-interface');
  searchInterface.setAttribute('search-hub', config.hub);
  searchInterface.setAttribute('reflect-state-in-url', String(config.urlState));
  searchInterface.setAttribute('language', config.language);

  if (config.hideSearchBox) widget.querySelector('[section="search"]').remove();
  if (config.hideFacets) widget.querySelector('[section="facets"]').remove();
  if (config.hideSort) widget.querySelector('atomic-sort-dropdown').remove();
  widget.querySelector(config.layout === 'grid' ? '.results-list' : '.results-grid').remove();

  const perPage = widget.querySelector('atomic-results-per-page');
  perPage.setAttribute('initial-choice', config.perPage);
  widget.querySelector('atomic-search-box')?.setAttribute('minimum-query-length', config.minQuery);
  return searchInterface;
}

/**
 * Loads and decorates the search widget.
 * @param {Element} widget The widget element
 */
export default async function decorate(widget) {
  const config = readSearchConfig(widget);
  const searchInterface = configureMarkup(widget, config);
  await loadAtomic();

  await searchInterface.initialize({
    ...COVEO,
    // POC reads the live prod index: keep it out of prod analytics/ML.
    analytics: { enabled: false },
    preprocessRequest: (request) => {
      if (typeof request.body !== 'string') return request;
      try {
        const body = JSON.parse(request.body);
        // amd_lang routes the query to the "English" pipeline; the default one returns nothing.
        body.context = { ...body.context, amd_lang: config.language };
        if (config.advancedQuery) {
          body.cq = [body.cq, config.advancedQuery].filter(Boolean).join(' AND ');
        }
        request.body = JSON.stringify(body);
      } catch {
        // non-JSON body: leave untouched
      }
      return request;
    },
  });
  await searchInterface.executeFirstSearch();
}

import { readBlockConfig } from './aem.js';
import { loadResource } from './widget.js';

export const ATOMIC_BASE = 'https://static.cloud.coveo.com/atomic/v3.64.1';
export const HEADLESS_URL = 'https://static.cloud.coveo.com/headless/commits/0cc3d4ec6e200bfb1257962867487eb51c2c2851/headless.esm.js';
let atomicPromise;
const configurations = new Map();

export function element(name, attributes = {}, children = []) {
  const node = document.createElement(name);
  Object.entries(attributes).forEach(([key, value]) => {
    if (value !== undefined && value !== '') node.setAttribute(key, String(value));
  });
  node.append(...children);
  return node;
}

export function normalizeConfig(config, searchOnly = true) {
  const names = [
    'type', 'display', 'search-hub', 'query', 'filter', 'config-path', 'language',
    'items-per-page', 'minimum-query-length', 'hide-search-box', 'hide-facets', 'hide-sort',
    'generated-answer', 'url-state', 'field', 'label', 'display-values-as', 'hide-counts',
    'with-search', 'collapsed', 'enable-exclusion', 'number-of-values', 'sort-criteria',
    'custom-sort', 'allowed-values', 'ranges', 'currency', 'unit', 'unit-display',
    'with-date-picker', 'number-of-intervals', 'expressions', 'redirect-url',
  ];
  const aliases = {
    hub: 'search-hub', layout: 'display', perpage: 'items-per-page', minquery: 'minimum-query-length', urlstate: 'url-state',
  };
  return Object.fromEntries(Object.entries(config).filter(([, value]) => value !== '' && value !== undefined)
    .map(([key, value]) => {
      const compact = key.toLowerCase().replace(/-/g, '');
      const name = aliases[compact] || names.find((entry) => entry.replace(/-/g, '') === compact);
      return [name || key, typeof value === 'string' ? value.trim() : value];
    }).filter(([key]) => !searchOnly || names.includes(key)));
}

export function readConfig(block) {
  const rows = [...block.children].filter((row) => row.tagName === 'DIV');
  if (rows.some((row) => row.children.length !== 2 && row.textContent.trim())) {
    throw new Error('Coveo configuration requires key/value rows. Set key-value=true on this AEM component.');
  }
  return normalizeConfig(readBlockConfig(block), false);
}

export function flag(value, fallback = false) {
  if (value === undefined || value === '') return fallback;
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  throw new Error(`Invalid boolean: ${value}`);
}

export function resolveLanguage(override) {
  const metadata = document.head.querySelector('meta[name="locale"], meta[name="language"]')?.content;
  const fromPath = window.location.pathname.match(/^\/([a-z]{2}(?:[-_][a-z]{2})?)\//i)?.[1];
  const language = (override || metadata || fromPath || document.documentElement.lang || 'en').replace(/_/g, '-');
  const [canonical] = Intl.getCanonicalLocales(language);
  if (canonical.toLowerCase() === 'zh-cn') return 'zh-CN';
  if (canonical.toLowerCase() === 'zh-tw') return 'zh-TW';
  return canonical;
}

export function integer(value, fallback, min, max) {
  if (value === undefined || value === '') return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) throw new Error(`Invalid number: ${value}`);
  return number;
}

export function json(value, fallback) {
  return value === undefined || value === '' ? fallback : JSON.parse(value);
}

export function validateConfiguration(config) {
  if (!config || typeof config.organizationId !== 'string' || !config.organizationId.trim()
    || typeof config.accessToken !== 'string' || !config.accessToken.trim()) {
    throw new Error('Coveo organizationId and an approved public-search accessToken are required');
  }
  return config;
}

export async function loadConfiguration(configPath = '/coveo-config.local.json') {
  const url = new URL(configPath, window.location.href);
  if (url.origin !== window.location.origin) throw new Error('Coveo configuration must be same-origin');
  if (!configurations.has(url.href)) {
    configurations.set(url.href, (async () => {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Coveo configuration request failed (${response.status})`);
      return validateConfiguration(await response.json());
    })().catch((error) => {
      configurations.delete(url.href);
      throw error;
    }));
  }
  return configurations.get(url.href);
}

export function loadAtomic() {
  if (!atomicPromise) {
    atomicPromise = Promise.all([
      loadResource('link', { rel: 'stylesheet', href: `${ATOMIC_BASE}/themes/coveo.css` }),
      customElements.get('atomic-search-interface') ? Promise.resolve()
        : loadResource('script', { type: 'module', src: `${ATOMIC_BASE}/atomic.esm.js` }),
    ]).then(() => new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Atomic interface registration timed out')), 30000);
      customElements.whenDefined('atomic-search-interface').then(() => {
        clearTimeout(timeout);
        resolve();
      });
    })).catch((error) => {
      atomicPromise = undefined;
      throw error;
    });
  }
  return atomicPromise;
}

export function hasAnalyticsConsent() {
  const cookie = document.cookie.split(';').map((part) => part.trim())
    .find((part) => part.startsWith('OptanonConsent='));
  if (!cookie) return false;
  const groups = new URLSearchParams(cookie.slice('OptanonConsent='.length)).get('groups') || '';
  return groups.split(',').includes('C0002:1');
}

export function rewriteQuery(query, thesaurus) {
  let result = query;
  Object.entries(thesaurus).forEach(([key, value]) => {
    if (!key || typeof value !== 'string' || !value) throw new Error('Invalid Coveo thesaurus');
    const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result = result.split(new RegExp(escape(value), 'gi'))
      .map((part) => part.replace(new RegExp(`\\b${escape(key)}\\b`, 'gi'), value)).join(value);
  });
  return result;
}

export function requestMiddleware(request, origin, thesaurus = {}) {
  if (origin !== 'searchApiFetch') return request;
  const body = JSON.parse(request.body);
  body.facets?.forEach((facet) => facet.currentValues?.forEach((value) => {
    value.value = value.value.replace(/\+/g, 'xplusx');
  }));
  if (typeof body.q === 'string') body.q = rewriteQuery(body.q, thesaurus);
  return { ...request, body: JSON.stringify(body) };
}

export function showError(block, error, message = 'Search is unavailable. Check the Coveo configuration.') {
  // eslint-disable-next-line no-console
  console.error('Coveo search failed', error);
  block.replaceChildren(element('p', { role: 'alert' }, [message]));
  block.dataset.coveoError = 'true';
}

export async function initialize(searchInterface, config, language, query) {
  const consent = hasAnalyticsConsent();
  await searchInterface.initialize({
    organizationId: config.organizationId,
    accessToken: config.accessToken,
    analytics: {
      enabled: consent,
      analyticsMode: 'legacy',
      anonymous: true,
      analyticsClientMiddleware: (eventType, payload) => {
        if (hasAnalyticsConsent()) {
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({ event: `coveo-${eventType}`, coveoAnalyticsEventData: payload });
        }
        return payload;
      },
    },
    preprocessRequest: (request, origin) => requestMiddleware(request, origin, config.thesaurus),
    search: {
      preprocessSearchResponseMiddleware: (response) => {
        response.body.facets?.forEach((facet) => facet.values?.forEach((value) => {
          value.value = value.value.replace(/xplusx/g, '+');
        }));
        return response;
      },
      preprocessFacetSearchResponseMiddleware: (response) => {
        response.body.values?.forEach((value) => {
          value.displayValue = value.displayValue.replace(/xplusx/g, '+');
          value.rawValue = value.rawValue.replace(/xplusx/g, '+');
        });
        return response;
      },
    },
  });
  searchInterface.analytics = consent;
  const updateConsent = () => { searchInterface.analytics = hasAnalyticsConsent(); };
  const headless = await import(HEADLESS_URL);
  searchInterface.engine.dispatch(headless.loadContextActions(searchInterface.engine)
    .addContext({ contextKey: 'amd_lang', contextValue: language }));
  if (query) {
    searchInterface.engine.dispatch(headless.loadAdvancedSearchQueryActions(searchInterface.engine)
      .registerAdvancedSearchQueries({ cq: query }));
  }
  Object.entries(config.translations || {}).forEach(([namespace, translations]) => {
    searchInterface.i18n.addResourceBundle(language, namespace, translations);
  });
  window.addEventListener('OneTrustGroupsUpdated', updateConsent);
  return () => {
    window.removeEventListener('OneTrustGroupsUpdated', updateConsent);
    searchInterface.analytics = false;
  };
}

export const LIST_TEMPLATES = [
  'serverPartnerList', 'documentList', 'videoList', 'infinityHubList', 'pressList', 'blogsList',
  'partnerHostedDocList', 'claims', 'supportArticleList', 'boardsAndKitsList', 'ipCoresList',
  'webinarList', 'trainingList', 'customIconDefaultList', 'eventSessionsList', 'changelogsList', 'defaultList',
];
export const GRID_TEMPLATES = [
  'videoCard', 'pressCard', 'blogsCard', 'infinityHubCard', 'whereToBuyCard', 'alveoAppsCard',
  'openSourceProjectsCard', 'insightsCard', 'eventSessionsCard', 'defaultCard',
];

export function escapeHTML(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export async function addTemplates(list, names, config) {
  const response = await fetch(new URL('./coveo-result-templates.json', import.meta.url));
  if (!response.ok) throw new Error(`Coveo templates could not load (${response.status})`);
  const templates = await response.json();
  names.forEach((name) => {
    if (!templates[`${name}Template`]) throw new Error(`Missing result template: ${name}`);
    const markup = templates[`${name}Template`]
      .replace(/__LABEL_(.*?)__/g, (_, encoded) => {
        const label = decodeURIComponent(encoded);
        return escapeHTML(config.labels?.[label] || label);
      })
      .replaceAll('__PAGE_PATH__', escapeHTML(window.location.pathname));
    const container = document.createElement('template');
    container.innerHTML = markup;
    list.append(container.content);
  });
  return templates;
}

import {
  addTemplates, element, flag, GRID_TEMPLATES, initialize, integer, LIST_TEMPLATES,
  loadAtomic, loadConfiguration, normalizeConfig, readConfig, resolveLanguage,
} from '../../scripts/coveo.js';
import { buildFacet } from '../../blocks/coveo-facet/coveo-facet.js';
import { buildSort } from '../../blocks/coveo-sort/coveo-sort.js';

const SITE_QUERY = 'NOT(@amd_internal_filters=="Hide in Site Search" OR @amd_result_type=="Videos" OR (@sourcetype=="Lithium" AND @liboardinteractionstyle==("forum", "tkb")))';
const PRESETS = {
  site: { hub: 'Site', query: SITE_QUERY },
  community: { hub: 'Community', query: '@sourcetype==("Lithium")' },
  custom: { hub: '', query: '' },
};

export function readSearchConfig(widget, explicit = {}) {
  const options = {
    ...normalizeConfig(widget.dataset),
    ...normalizeConfig(widget.closest('.section')?.dataset || {}),
    ...normalizeConfig(explicit),
  };
  const type = options.type || 'site';
  if (!Object.hasOwn(PRESETS, type)) throw new Error('Invalid search type');
  const preset = PRESETS[type];
  const hub = options['search-hub'] || preset.hub;
  if (!hub) throw new Error('Custom search requires a search hub');
  const query = [preset.query, options.query, options.filter].filter(Boolean)
    .map((expression) => `(${expression})`).join(' AND ');
  if (type === 'custom' && !query) throw new Error('Custom search requires a fixed query');
  const display = options.display || (type === 'custom' ? 'grid' : 'list');
  if (!['list', 'grid', 'table'].includes(display)) throw new Error('Invalid result display');
  const perPage = integer(options['items-per-page'], 12, 12, 96);
  if (![12, 24, 48, 96].includes(perPage)) throw new Error('Items per page must be 12, 24, 48 or 96');
  return {
    type,
    hub,
    query,
    display,
    perPage,
    language: resolveLanguage(options.language),
    configPath: options['config-path'],
    minimumQueryLength: integer(options['minimum-query-length'], 0, 0, 100),
    hideSearchBox: flag(options['hide-search-box']),
    hideFacets: flag(options['hide-facets']),
    hideSort: flag(options['hide-sort']),
    generatedAnswer: flag(options['generated-answer']),
    urlState: flag(options['url-state'], true),
  };
}

function instrument(source, target) {
  [...source.attributes].filter((attribute) => attribute.name.startsWith('data-aue-'))
    .forEach((attribute) => target.setAttribute(attribute.name, attribute.value));
}

function configurationBlocks(section, name) {
  return [...(section?.querySelectorAll(`.${name}`) || [])];
}

export default async function decorate(widget, { options = {}, signal } = {}) {
  const settings = readSearchConfig(widget, options);
  const section = widget.closest('.section');
  const hosts = [...(section?.querySelectorAll('.coveo-search, .widget') || [])].filter((host) => host === widget
    || host.classList.contains('coveo-search')
    || host.dataset.widgetName === 'search'
    || host.querySelector('a[href*="/widgets/search/"]'));
  if (hosts.length > 1) throw new Error('Use exactly one search host per section');
  const searchInterface = widget.querySelector('atomic-search-interface');
  if (!searchInterface) throw new Error('Search widget requires its static HTML shell');
  widget.classList.add('coveo-search-widget');
  searchInterface.setAttribute('search-hub', settings.hub);
  searchInterface.setAttribute('language', settings.language);
  searchInterface.setAttribute('reflect-state-in-url', settings.urlState);
  const config = await loadConfiguration(settings.configPath);
  signal?.throwIfAborted();
  const facets = settings.hideFacets ? [] : configurationBlocks(section, 'coveo-facet');
  const sorts = settings.hideSort ? [] : configurationBlocks(section, 'coveo-sort');
  if (sorts.length > 1) throw new Error('Use at most one Coveo Sort per section');
  const facetArea = widget.querySelector('[section="facets"]');
  facets.forEach((facet) => {
    const node = buildFacet(readConfig(facet));
    instrument(facet, node);
    facetArea.append(node);
  });
  if (!facets.length) facetArea.remove();
  const sortArea = widget.querySelector('.coveo-sort-slot');
  sorts.forEach((sort) => {
    const node = buildSort(readConfig(sort));
    instrument(sort, node);
    sortArea.append(node);
  });
  if (!sorts.length) sortArea.remove();
  if (!facets.length && !sorts.length) widget.querySelector('atomic-refine-toggle').remove();
  if (settings.hideSearchBox) widget.querySelector('[section="search"]').remove();
  else widget.querySelector('atomic-search-box').setAttribute('minimum-query-length', settings.minimumQueryLength);
  widget.querySelector('atomic-results-per-page').setAttribute('initial-choice', settings.perPage);
  const folded = settings.display === 'list' && settings.type !== 'custom';
  const resultClass = folded ? 'folded' : settings.display;
  const list = widget.querySelector(`.coveo-results-${resultClass}`);
  widget.querySelectorAll('atomic-result-list, atomic-folded-result-list').forEach((node) => {
    if (node !== list) node.remove();
  });
  const names = {
    list: LIST_TEMPLATES, grid: GRID_TEMPLATES, table: ['certifiedDriversTable'],
  }[settings.display];
  const templates = await addTemplates(list, folded ? ['community', ...names] : names, config);
  const fields = new Set(['description', 'workphone']);
  [...JSON.stringify(templates).matchAll(/amd_[a-z0-9_]+|limessageissolution|lithreadhassolution|ytlikecount/g)]
    .forEach((match) => fields.add(match[0]));
  searchInterface.setAttribute('fields-to-include', JSON.stringify([...fields]));
  const answer = widget.querySelector('.coveo-answer');
  if (settings.generatedAnswer) {
    if (!config.searchAgentId && !config.answerConfigurationId) throw new Error('Generated answers require agent/answer configuration');
    answer.append(element('atomic-generated-answer', {
      collapsible: 'true',
      'with-toggle': 'true',
      'agent-id': config.searchAgentId,
      'answer-configuration-id': config.answerConfigurationId,
    }, [element('span', { slot: 'disclaimer' }, [
      config.labels?.aiDisclaimer || 'This response was generated by AI. AI-generated content may contain errors. Verify any important information.',
    ])]));
  } else answer.remove();
  await import('../../scripts/coveo-widgets.js');
  // Atomic registers elements present in the DOM; attach the shell before waiting for the SDK.
  await loadAtomic();
  signal?.throwIfAborted();
  const cleanup = await initialize(searchInterface, {
    ...config, thesaurus: settings.generatedAnswer ? config.thesaurus : {},
  }, settings.language, settings.query);
  if (signal?.aborted) { cleanup(); return undefined; }
  const sources = [...configurationBlocks(section, 'coveo-facet'), ...configurationBlocks(section, 'coveo-sort')];
  const restore = sources.map((source) => {
    const wrapper = source.parentElement;
    const { hidden } = wrapper;
    source.dataset.coveoComposed = 'true';
    wrapper.hidden = true;
    return () => { wrapper.hidden = hidden; delete source.dataset.coveoComposed; };
  });
  const dispose = () => {
    cleanup();
    restore.forEach((reset) => reset());
  };
  try {
    searchInterface.executeFirstSearch();
  } catch (error) {
    dispose();
    throw error;
  }
  return dispose;
}

import {
  element, integer, json, showError,
} from '../../scripts/coveo.js';

export function buildFacet(options) {
  if (!options.field || !/^[a-z][a-z0-9_]*$/i.test(options.field)) throw new Error('Facet requires a valid Coveo field');
  const type = options.type || 'categorical';
  const types = {
    categorical: 'atomic-facet',
    numeric: 'atomic-numeric-facet',
    timeframe: 'atomic-timeframe-facet',
    rating: 'atomic-rating-facet',
    'rating-range': 'atomic-rating-range-facet',
  };
  if (!types[type]) throw new Error('Invalid facet type');
  const attributes = {
    field: options.field,
    label: options.label || options.field,
    'display-values-as': options['display-values-as'] || 'checkbox',
    class: options['hide-counts'] === 'true' ? 'hide-count' : undefined,
  };
  if (type === 'categorical') {
    const customSort = json(options['custom-sort'], []);
    const allowedValues = json(options['allowed-values'], []);
    if (![customSort, allowedValues].every((values) => Array.isArray(values)
      && values.every((value) => typeof value === 'string'))) {
      throw new Error('Facet custom sort and allowed values must be JSON string arrays');
    }
    Object.assign(attributes, {
      'with-search': options['with-search'] === 'true',
      'is-collapsed': options.collapsed === 'true',
      'number-of-values': integer(options['number-of-values'], 8, 1, 100),
      'enable-exclusion': options['enable-exclusion'] === 'true',
      'sort-criteria': options['sort-criteria'] || 'automatic',
      'custom-sort': JSON.stringify(customSort),
      'allowed-values': JSON.stringify(allowedValues),
    });
  }
  if (type.startsWith('rating')) attributes['number-of-intervals'] = integer(options['number-of-intervals'], 5, 1, 10);
  if (type === 'timeframe') {
    attributes['with-date-picker'] = options['with-date-picker'] === 'true';
  }
  const node = element(types[type], attributes);
  const ranges = json(options.ranges, []);
  if (!Array.isArray(ranges)) throw new Error('Facet ranges must be a JSON array');
  if (type === 'numeric') {
    attributes['sort-criteria'] = options['sort-criteria'] || 'ascending';
    if (options.currency) node.append(element('atomic-format-currency', { currency: options.currency }));
    else if (options.unit) {
      node.append(element('atomic-format-unit', {
        unit: options.unit, 'unit-display': options['unit-display'] || 'short',
      }));
    }
    ranges.forEach((range) => {
      const valid = Number.isFinite(range.start) && Number.isFinite(range.end);
      if (!valid || range.start >= range.end) {
        throw new Error('Invalid numeric facet range');
      }
      node.append(element('atomic-numeric-range', range));
    });
  } else if (type === 'timeframe') {
    ranges.forEach((range) => {
      if (!range.unit || !range.label) throw new Error('Timeframes require unit and label');
      node.append(element('atomic-timeframe', range));
    });
  }
  if (type === 'numeric') node.setAttribute('sort-criteria', attributes['sort-criteria']);
  return node;
}

export default function decorate(block) {
  if (!block.closest('.section')?.querySelector('.coveo-search, .widget, .coveo-search-widget')) {
    showError(block, new Error('Place facets in a section with Coveo Search'));
  }
}
